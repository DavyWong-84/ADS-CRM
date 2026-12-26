// Written by tools/sound/effects.py: where each effect lies in assets/sound/effects.mp3, [start, length] in seconds.
// A short knock at 0.1 s tells how much silence the phone's decoder put in front.
export const KNOCK_AT = 0.1;
export const SHOTS = {
  click: [0.3505, 0.07],
  tap: [0.5408, 0.356],
  reject: [1.0171, 0.6],
  error: [1.7371, 0.749],
  add: [2.6059, 0.45],
  plop: [3.1759, 0.318],
  pour: [3.6137, 0.73],
  toss: [4.4635, 0.642],
  lid: [5.2251, 0.249],
  clink: [5.5937, 0.417],
  serve: [6.1306, 0.579],
  perfect: [6.8298, 1.4],
  burn: [8.3498, 0.853],
  trash: [9.3232, 0.291],
  arrive: [9.7344, 0.633],
  happy: [10.4874, 0.638],
  angry: [11.2451, 0.731],
  coin: [12.0961, 0.812],
  buy: [13.0279, 0.951],
  xp: [14.0985, 0.754],
  star: [14.9723, 0.923],
  levelup: [16.0149, 2.118],
  win: [18.2532, 2.427],
  lose: [20.8006, 1.799],
  fever: [22.7198, 1.7],
  feverEnd: [24.5398, 1.4],
};
// loops: the stretch that goes round; a little of it stands before and after
export const LOOP_CUTS = {
  sizzle: [26.4597, 5.89],
  fever: [33.2697, 7.64],
  boil: [41.8297, 3.59],
  coals: [46.3397, 6.89],
  steam: [54.1497, 3.89],
};
