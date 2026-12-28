// What is built but waits for a nod before players see it. false: no way in, nothing shows. The trial build has it
// all; for a look at it elsewhere open the page with ?debug=1&show=court,guide.
import { TRIAL } from './flags.js';

const asked = new URLSearchParams(globalThis.location?.search ?? '');
const looking = asked.has('debug') ? (asked.get('show') ?? '').split(',') : [];
const shown = (name, live) => live || TRIAL || looking.includes(name);

export const COURT_SHOWN = shown('court', true);     // 美食中心: its button on the home page
export const GUIDE_SHOWN = shown('guide', true);     // 小抄: the blue numbers on the trays
export const DELIVERY_SHOWN = shown('delivery', true);     // 外卖守店: its button on the home page
/** The kitchen in the light of the evening sun, with a big wok on a wooden counter (stage.js, art/). */
export const BRIGHT = shown('bright', true);
/** The staff under their names (阿明 …), with titles from the street, new colours for the grades and new faces. */
export const CREW_SHOWN = shown('crew', true);
export const FESTS_SHOWN = shown('fests', true);        // 活动: the three events that take turns (game/fests.js)
export const SS_SHOWN = shown('ss', false);              // SS 级: the grade above S, and the six hidden people (game/staff.js HIDDEN)
