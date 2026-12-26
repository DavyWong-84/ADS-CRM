// Who stands at the picture kitchen's counter: every kind of customer has two looks (assets/kitchen/guest-<kind>-<a|b>-<mood>.webp).
export const MOODS = ['joy', 'ok', 'wait', 'mad'];
export const customerSpots = {
  /** A look for this customer; somebody who comes back looks the same, and no two alike stand side by side. */
  lookFor(customer, present) {
    const seed = customer.regular ? customer.regular.seed : customer.uid, looks = [`${customer.type}-a`, `${customer.type}-b`], mine = looks[Math.abs(Math.floor(seed)) % 2];
    return !customer.regular && present.includes(mine) && !present.includes(looks[1 - looks.indexOf(mine)]) ? looks[1 - looks.indexOf(mine)] : mine;
  },
  src: (dir, look, mood) => `${dir}guest-${look}-${mood}.webp`,
};
