// The twelve prizes of the growing shop, three versions of each. buildDecor(id, version) makes
// the bare model; where it stands and what comes with it is the business of the venues.
import { withTolerance } from './shape.js';
import { thin } from './pack.js';
import { HAWKER_DECOR } from './decor-hawker.js';
import { KOPITIAM_DECOR } from './decor-kopitiam.js';
import { DAICHOW_DECOR } from './decor-daichow.js';
import { LAMPS, TREASURES } from './decor-restaurant.js';
import { MAIN_WALLS } from './decor-mainwall.js';

const DECOR = { ...HAWKER_DECOR, ...KOPITIAM_DECOR, ...DAICHOW_DECOR, 'restaurant-3': LAMPS, 'restaurant-6': TREASURES, 'restaurant-9': MAIN_WALLS };

export const buildDecor = (id, version) => DECOR[id][version]();

/** The same with fewer points, for where it is seen from further away: details smaller than `cell` metres are drawn together. */
export const leaner = (id, version, cell = 0.01) => thin(withTolerance(cell / 3, () => buildDecor(id, version)), cell);
