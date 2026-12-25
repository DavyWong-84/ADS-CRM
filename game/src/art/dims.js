// Shared world dimensions (1 unit ≈ 1 metre at toy scale). READ-ONLY for art modules.
//
// Axes: +X = screen right, +Y = up, +Z = toward the camera / the cook (bottom of the
// portrait screen), -Z = toward the street (top of the screen).
// The player is the cook: the camera sits above the cook's side of the counter and
// looks down across the counter at customers standing on the far (-Z) side.
export const D = {
  // counter (the steel worktop everything sits on)
  counterY: 0.9, // top surface height
  counterW: 2.6, // x from -1.3 to 1.3
  counterZ0: -0.62, // customer-side edge
  counterZ1: 1.95, // cook-side edge

  // customers stand on the ground (y = 0) behind the counter, facing +Z
  customerZ: -1.15,
  customerX: [-0.86, 0, 0.86],
  customerH: 1.62, // feet to top of head (chibi: big head, short body)
  customerHeadR: 0.3,

  // pass: finished dishes waiting on plates
  passZ: -0.3,
  passX: [-0.86, 0, 0.86],
  plateR: 0.2, // dinner plate radius; a plated dish is at most 0.16 high

  // cooking row
  wokZ: 0.42,
  wokX: [-0.86, 0, 0.86],
  wokR: 0.36, // outer rim radius
  wokDepth: 0.15, // rim height above the lowest inner point
  wokFoodR: 0.24, // food inside the wok stays within this radius

  // ingredient trays: two rows, up to 6 columns
  trayZ: [1.12, 1.58],
  trayW: 0.48, // outer size of one tray at 5 columns
  trayD: 0.4,
  trayH: 0.07, // rim height above the counter

  // ---- stage 2 (茶室). The cooking row holds up to four stations at stationColumns(n),
  // z = wokZ. Every station there fits a footprint 0.60 wide (x) and 0.62 deep (z).
  stationW: 0.6,
  stationD: 0.62,
  // soup pot on a gas burner: what is cooking floats at the broth surface
  potR: 0.23, // outer radius of the pot body
  potFoodR: 0.185, // contents stay inside this radius
  // charcoal toast grill: food lies on its wire rack
  grillW: 0.56, // outer box (x)
  grillD: 0.44, // outer box (z)
  grillFoodW: 0.44, // food on the rack stays inside this rectangle (x)
  grillFoodD: 0.3, // (z)
  // drinks tray (水吧): one cup, mug or glass stands on its mat
  barW: 0.56,
  barD: 0.44,
  drinkR: 0.105, // a drink with its saucer stays inside this radius
  drinkH: 0.21, // and under this height

  // ---- stage 3 (大炒): two woks, then a claypot stove and a bamboo steamer. Each of the
  // two new stations fits a footprint 0.56 wide (x) and 0.62 deep (z).
  smallStationW: 0.56,
  claypotR: 0.2, // outer radius of the claypot at its rim
  claypotFoodR: 0.15, // what cooks inside stays within this radius
  steamerR: 0.255, // outer radius of the bamboo steamer basket
  steamerFoodR: 0.19, // the plate inside the basket

  // ---- stage 4 (酒楼): one wok, a charcoal roaster with a turning spit, the bamboo steamer
  // and a cold platter stand. The two new stations fit the same 0.56 x 0.62 footprint.
  roastR: 0.095, // what roasts on the spit stays within this radius around the spit's axis (the x axis)
  roastHalfL: 0.18, // and within this distance left and right of the station centre
  platterR: 0.25, // outer radius of the round serving platter on the cold stand
  platterFoodR: 0.2, // what is arranged on it stays within this radius
};

// x centres of n cooking stations in the cooking row (n = 1..4)
export function stationColumns(n) {
  if (n <= 1) return [0];
  if (n === 2) return [-0.49, 0.49];
  if (n === 3) return [-0.86, 0, 0.86];
  return [-0.975, -0.325, 0.325, 0.975];
}

// Width a station of each type takes in the cooking row.
export const STATION_WIDTH = { wok: 0.72, pot: 0.6, grill: 0.6, bar: 0.6, claypot: 0.56, steamer: 0.56, roaster: 0.56, platter: 0.56 };

// x centres for a row of stations given by type, left to right. Up to three stand at
// stationColumns; four are packed by their widths so that wide woks and narrow stoves fit.
export function stationLayout(types) {
  if (types.length <= 3) return stationColumns(types.length);
  const widths = types.map((t) => STATION_WIDTH[t] || D.stationW);
  const gap = Math.max(0, (D.counterW - widths.reduce((a, w) => a + w, 0)) / types.length);
  let x = -D.counterW / 2 + gap / 2;
  return widths.map((w) => { const centre = x + w / 2; x += w + gap; return centre; });
}

// x centres of n tray columns spread across the counter
export function trayColumns(n) {
  const pitch = D.counterW / n;
  return Array.from({ length: n }, (_, i) => -D.counterW / 2 + pitch * (i + 0.5));
}

// outer width of one tray when a row holds n of them (six narrower trays fit where five do)
export const trayWidth = (n) => (n <= 5 ? D.trayW : 0.4);
