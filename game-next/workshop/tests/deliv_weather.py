p='src/game/delivery.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
sub("""/** What happens on the way: two of them in a run. seconds: how long. */
export const EVENTS = {
  rain: { seconds: 26, text: '下雨了！路上慢，小费多' },
""","""/**
 * The sky over a run; it changes twice. In the rain more people stay in and order, the way costs more, riding is slower, and riders
 * stay away: how likely each of them does, by the step of 骑手补贴 (PROMOS.ride). One who stays away comes for CALL_RM extra a trip.
 */
export const WEATHER = {
  sun: { name: '晴天', speed: 1, way: 1, pull: 1, tip: 1, away: [0, 0, 0, 0] },
  drizzle: { name: '小雨', speed: 0.86, way: 1.2, pull: 1.15, tip: 1.2, away: [0.35, 0.25, 0.15, 0] },
  storm: { name: '大雨', speed: 0.66, way: 1.6, pull: 1.35, tip: 1.6, away: [0.8, 0.6, 0.4, 0.15] },
};
export const CALL_RM = 3;
/** What happens on the way: one of them in a run. seconds: how long. */
export const EVENTS = {
""")
sub("const RAIN = 0.68, JAM = 0.42, RAIN_TIP = 1.6;","const JAM = 0.42;")
sub("way: { from: 2.5, km: 0.9, most: 7, rain: 1.5 }","way: { from: 2.5, km: 0.9, most: 7 }")
sub("by distance, more in rain, less with","by distance, up to 1.6 times that in the rain, less with")
sub("rain = false, level = 0","dear = 1, level = 0")
sub("const way = cent(Math.min(w.most, w.from + w.km * Math.max(0, long * PAY.km - 1)) + (rain ? w.rain : 0)), ride","const way = cent(Math.min(w.most, w.from + w.km * Math.max(0, long * PAY.km - 1)) * dear), ride")
sub("rain: state.event?.id === 'rain', level, promo","dear: WEATHER[state.sky.id].way, level, promo")
sub("trip: null, x: SHOP.x","trip: null, away: false, x: SHOP.x")
sub("cooks, riders, event: null, counter: 0","cooks, riders, event: null, sky: { id: 'sun', left: 0 }, called: 0, counter: 0")
sub("slice(0, 2).map((id, i) => ({ id, at: [42, 104][i] + roll() * 14 }));","slice(0, 1).map((id) => ({ id, at: 82 + roll() * 22 }));\n  // the sky: how it is at the start is seen before the run (forecast), then it changes twice\n  const skies = forecastOf(seed, lesson);\n  state.sky = { id: skies[0].id, left: skies[0].seconds };")
sub("pull; }\n    }" if "pull; }\n    }" in s else " / quick ** 0.7 / pull; }"," / quick ** 0.7 / pull / WEATHER[state.sky.id].pull; }")
sub("const slowOf = (rider) => (state.event?.id === 'rain' ? RAIN : 1) *","const slowOf = (rider) => WEATHER[state.sky.id].speed *")
sub("(state.event?.id === 'rain' ? RAIN_TIP : 1)","WEATHER[state.sky.id].tip")
sub("  /* --------------------------------------------------------- the kitchen */","""  // The sky changes: whoever is not on the road may stay away until it is dry again (never all of them).
  function weather(id) {
    state.sky = { id, left: skies[0]?.seconds ?? 0 };
    const chance = WEATHER[id].away[stepOf(promo, 'ride')], gone = riders.filter((rider) => { const go = !rider.trip && roll() < chance; rider.away = go; return go; });
    if (gone.length === riders.length) gone.pop().away = false;
    say('sky', { id, away: gone.map((rider) => riders.indexOf(rider)) });
  }
  /** A rider who stays away is asked to come for more money: from the shop's own pocket. */
  function call(index) {
    const rider = riders[index];
    if (!rider?.away || state.over) return { ok: false };
    rider.away = false;
    state.called = cent(state.called + CALL_RM); state.money = cent(state.money - CALL_RM);
    say('called', { rider: index, rm: CALL_RM });
    return { ok: true, rm: CALL_RM };
  }

  /* --------------------------------------------------------- the kitchen */""")
sub("if (!rider || rider.trip) return { ok: false, reason: 'away' };","if (!rider || rider.trip) return { ok: false, reason: 'busy' };\n    if (rider.away) return { ok: false, reason: 'away' };")
sub("    if (!state.waiting && plan.length && state.time >= plan[0].at) begin(plan.shift());","    if (!state.waiting && skies.length > 1 && (state.sky.left -= dt) <= 0) { skies.shift(); weather(skies[0].id); }\n    if (!state.waiting && plan.length && state.time >= plan[0].at) begin(plan.shift());")
sub("return { state, step, accept, suggest, send, close, result,","return { state, step, accept, suggest, send, call, close, result, skies: () => skies,")
sub("const { onTime, late, lost, counter, food, refund, money,","const { onTime, late, lost, counter, food, refund, called, money,")
sub("state[key]])), refund, net:","state[key]])), refund, called, net:")
sub("all of COSTS, refund, net:","all of COSTS, refund, called: paid to riders who stayed away, net:")
sub("function dice(seed) {","""/** The sky of a run, known before it starts: [{ id, seconds }], three of them. */
export function forecastOf(seed, lesson = false) {
  const roll = dice(seed ^ 0x51f15e), first = roll() < 0.7 ? 'sun' : 'drizzle', kinds = first === 'sun' ? [roll() < 0.55 ? 'storm' : 'drizzle', 'sun'] : [roll() < 0.6 ? 'storm' : 'sun', roll() < 0.5 ? 'sun' : 'drizzle'];
  return lesson ? [{ id: 'sun', seconds: 1e9 }] : [first, ...kinds].map((id, i) => ({ id, seconds: [44 + roll() * 16, 46 + roll() * 14, 1e9][i] }));
}

function dice(seed) {""")
open(p,'w',encoding='utf-8').write(s)
