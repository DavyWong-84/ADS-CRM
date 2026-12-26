// Where the shops stand in the picture of the street on the home page (assets/town, made by
// tools/townshots.cjs from dev/town). All numbers are px of that picture.
//   picture        the street without the four shops: each has its empty, fenced lot there
//   focus          top and bottom of the part that always has to show (the four shops)
//   shops[id].box  [left, top, width, height] of the shop's own pictures, laid over the street:
//                    site  scaffolding: the player is working on this venue
//                    open  it trades       grand  the same from building level 11
//   shops[id].top  the point over its roof where the till bubble hangs
//   shops[id].name the middle of the place for its name plate, at the kerb in front
const shop = (id, box, top, name) => ({ box, top, name, site: `assets/town/${id}-site.webp`, open: `assets/town/${id}-open.webp`, grand: `assets/town/${id}-grand.webp` });
export const TOWN = {
  picture: 'assets/town/town.webp', width: 900, height: 1950, focus: [330, 1440],
  shops: {
    hawker: shop('hawker', [14, 1056, 446, 396], [325, 1180], [240, 1412]),
    kopitiam: shop('kopitiam', [442, 748, 448, 478], [538, 866], [660, 1190]),
    daichow: shop('daichow', [10, 546, 450, 456], [270, 605], [240, 968]),
    restaurant: shop('restaurant', [440, 284, 460, 496], [682, 372], [660, 746]),
  },
};
