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
};

// x centres of n tray columns spread across the counter
export function trayColumns(n) {
  const pitch = D.counterW / n;
  return Array.from({ length: n }, (_, i) => -D.counterW / 2 + pitch * (i + 0.5));
}
