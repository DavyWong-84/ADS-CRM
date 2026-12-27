// The pictures of the big guests (大客人) outside the kitchen: one file each, four faces in it (joy, ok, wait, mad).
import { h } from './dom.js';

export const bossSheet = (who) => `./assets/boss/${who}.webp`;
/** The guest as a picture of the size its class gives it. */
export const bossPic = (who, mood = 'joy', cls = '') => h('i', { class: 'nl-who ' + cls, 'data-mood': mood, 'aria-hidden': 'true', style: { 'background-image': `url("${new URL(bossSheet(who), document.baseURI).href}")` } });
