// What is built but waits for a nod before players see it. false: no way in, nothing shows. The trial build has it
// all; for a look at it elsewhere open the page with ?debug=1&show=court,guide.
import { TRIAL } from './flags.js';

const asked = new URLSearchParams(globalThis.location?.search ?? '');
const looking = asked.has('debug') ? (asked.get('show') ?? '').split(',') : [];
const shown = (name, live) => live || TRIAL || looking.includes(name);

export const COURT_SHOWN = shown('court', false);     // 美食中心: its button on the home page
export const GUIDE_SHOWN = shown('guide', false);     // 小抄: the blue numbers on the trays
export const DELIVERY_SHOWN = shown('delivery', false);     // 外卖中心: its button on the home page
/** The kitchen in the light of the evening sun, with a big wok on a wooden counter (stage.js, art/). */
export const BRIGHT = shown('bright', false);
/** The staff under their new names (Ah Beng …), with titles from the street, new colours for the grades and new faces. */
export const CREW_SHOWN = shown('crew', false);
