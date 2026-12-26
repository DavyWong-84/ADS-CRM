// What the player has done since the first day, for what looks back on it (a wall of achievements, a
// book of dishes). Only counts, on save.ever { dishes: { ckt: 120 }, counts: { serve: 900, combo: 14 } }.
const MOST = ['combo'];             // of these the best is kept, the others add up

export function remember(save, counts, dishes = {}) {
  const { ever } = save;
  for (const [key, n] of Object.entries(counts)) if (n > 0) ever.counts[key] = MOST.includes(key) ? Math.max(ever.counts[key] ?? 0, n) : (ever.counts[key] ?? 0) + n;
  for (const [recipe, n] of Object.entries(dishes)) if (n > 0) ever.dishes[recipe] = (ever.dishes[recipe] ?? 0) + n;
}
