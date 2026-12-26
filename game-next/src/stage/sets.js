// The scenery of each venue: backdrop, counter, the frame above it and the small props
// that fill whatever part of the counter a level leaves empty. The stage builds one
// set per venue and keeps it for all of that venue's levels.
import { D } from '../art/dims.js';
import * as Stall from '../art/stall.js';
import { street } from '../art/street.js';
import * as Kopi from '../art/kopitiam.js';
import * as Dai from '../art/daichow.js';
import * as Resto from '../art/resto.js';
import * as Court from '../art/foodcourt.js';

// How far each backdrop is toned down so the counter keeps the player's eye.
const STREET_CALM = 0.38;
const HALL_CALM = 0.3;
const YARD_CALM = 0.38;
const BANQUET_CALM = 0.25;
const COURT_CALM = 0.16;

const Y = D.counterY;
const EDGE = D.counterW / 2;

/**
 * Each set: {
 *   backdrop(styleName) -> Object3D at the world origin
 *   counter() -> Object3D        worktop at y = D.counterY
 *   frame(name) -> Object3D      posts, roof and the signboard carrying `name`
 *   fixtures(add)                things standing around the counter for the whole venue
 *   dress(add, { stations, holds, menu })   counter-top props for one level; `add(obj, x, y, z, ry)`;
 *                                stations = 4 or holds = 3 also mean: no room for things in that row
 * }
 */
export const SETS = {
  // 路边炒档: a wok cart at a night market
  hawker: {
    backdrop: (styleName) => street({ seed: 1, calm: styleName === 'night' ? STREET_CALM : 0 }),
    counter: () => Stall.stallCounter(),
    frame: (name) => Stall.stallFrame({ name }),
    fixtures(add) {
      add(Stall.gasTank(), EDGE + 0.42, 0, 0.9);
    },
    dress(add, { stations, holds, menu }) {
      if (holds <= 2) {
        add(Stall.plateStack(5), -EDGE + 0.27, Y, D.passZ + 0.02);
        add(Stall.sauceRack(), EDGE - 0.27, Y, D.passZ + 0.03);
      }
      if (holds <= 1) {
        add(Stall.luckyCat(), -0.68, Y, D.passZ - 0.02, 0.25);
        add(Stall.tipJar(), 0.66, Y, D.passZ + 0.02);
      }
      if (stations <= 2) {
        add(Stall.chopstickHolder(), EDGE - 0.2, Y, D.wokZ - 0.12);
        add(Stall.orderBell(), -EDGE + 0.2, Y, D.wokZ - 0.1);
      }
      if (stations <= 1) {
        add(Stall.towel(), EDGE - 0.62, Y, D.wokZ + 0.1, -0.3);
        add(Stall.menuBoard(menu), -EDGE + 0.66, Y, D.wokZ - 0.02, 0.2);
      }
    },
  },

  // 茶室: the food corner inside an old coffee shop, in the morning
  kopitiam: {
    backdrop: () => Kopi.kopitiamHall({ seed: 1, calm: HALL_CALM }),
    counter: () => Kopi.kopitiamCounter(),
    frame: (name) => Kopi.kopitiamFrame({ name }),
    fixtures() {},
    dress(add, { holds }) {
      if (holds <= 2) {
        add(Kopi.cupStack(), -EDGE + 0.24, Y, D.passZ + 0.02);
        add(Kopi.biscuitJar(), EDGE - 0.24, Y, D.passZ + 0.02);
      }
      if (holds <= 1) {
        add(Kopi.thermos(), -0.66, Y, D.passZ - 0.02);
        add(Kopi.milkTins(), 0.64, Y, D.passZ);
        add(Kopi.orderSpike(), 0.4, Y, D.passZ + 0.04);
      }
    },
  },

  // 大炒: the player's own open-air restaurant, at night
  daichow: {
    backdrop: (styleName) => Dai.daichowYard({ seed: 1, calm: styleName === 'night' ? YARD_CALM : 0 }),
    counter: () => Dai.daichowCounter(),
    frame: (name) => Dai.daichowFrame({ name }),
    fixtures() {},
    dress(add, { holds }) {
      if (holds <= 2) {
        add(Dai.bowlStack(), -EDGE + 0.24, Y, D.passZ + 0.02);
        add(Dai.teaPot(), EDGE - 0.26, Y, D.passZ + 0.02);
      }
      if (holds <= 1) {
        add(Dai.chilliSaucer(), -0.66, Y, D.passZ);
        add(Dai.orderPad(), 0.62, Y, D.passZ + 0.02);
      }
    },
  },

  // 酒楼: the kitchen pass of the player's banquet restaurant, in the evening
  restaurant: {
    backdrop: () => Resto.restoHall({ seed: 1, calm: BANQUET_CALM }),
    counter: () => Resto.restoCounter(),
    frame: (name) => Resto.restoFrame({ name }),
    fixtures() {},
    dress(add, { holds }) {
      if (holds <= 2) {
        add(Resto.napkinStack(), -EDGE + 0.24, Y, D.passZ + 0.02);
        add(Resto.teaCups(), EDGE - 0.26, Y, D.passZ + 0.02);
      }
      if (holds <= 1) {
        // (no call bell: the steamer's raised lid would sit right on top of it)
        add(Resto.orchidPot(), -0.66, Y, D.passZ);
        add(Resto.menuStand(), 0.64, Y, D.passZ);
      }
    },
  },

  // 美食中心: a stall in the bright food court of a mall
  foodcourt: {
    backdrop: () => Court.courtHall({ seed: 1, calm: COURT_CALM }),
    counter: () => Court.courtCounter(),
    frame: (name) => Court.courtFrame({ name }),
    fixtures() {},
    dress(add, { holds }) {
      if (holds <= 2) {
        add(Court.pagers(), -EDGE + 0.24, Y, D.passZ + 0.02);
        add(Court.cutlery(), EDGE - 0.22, Y, D.passZ + 0.02);
      }
      if (holds <= 1) add(Court.stallNumber(), 0.64, Y, D.passZ);
    },
  },
};

export function setFor(stageId, stageDef) {
  const set = SETS[stageDef.set || stageId];
  if (!set) throw new Error(`sets: no scenery for venue "${stageDef.set || stageId}"`);
  return set;
}
