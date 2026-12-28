// Who stands at the picture kitchen's counter: every kind of customer has two looks (assets/kitchen/guest-<kind>-<a|b>.webp),
// each a row of four square pictures, one a mood.
export const MOODS = ['joy', 'ok', 'wait', 'mad'];
export const customerSpots = {
  /** A look for this customer; somebody who comes back looks the same, and no two alike stand side by side. */
  lookFor(customer, present) {
    const seed = customer.regular ? customer.regular.seed : customer.uid, looks = [`${customer.type}-a`, `${customer.type}-b`], mine = looks[Math.abs(Math.floor(seed)) % 2];
    return !customer.regular && present.includes(mine) && !present.includes(looks[1 - looks.indexOf(mine)]) ? looks[1 - looks.indexOf(mine)] : mine;
  },
  /** Every picture a customer of this kind may have. */
  all: (dir, type) => ['a', 'b'].map((look) => `${dir}guest-${type}-${look}.webp`),
  src: (dir, look) => `${dir}guest-${look}.webp`,
  /** Which part of the row a square <img> with object-fit: cover shows. */
  part: (mood) => `${(MOODS.indexOf(mood) * 100) / (MOODS.length - 1)}% 0`,
};
