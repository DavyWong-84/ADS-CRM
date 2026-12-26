// What a bought upgrade looks like in the shop itself. One file per venue; each
// exports UPGRADE_LOOKS = { <upgrade id>: (level, env) => Object3D[] }. A function builds and
// places the things of one upgrade (level 1, 2, ...) with env.add(obj, x, y, z, ry) and
// returns what it added, so that the stage can let a new purchase drop in.
//
// env = {
//   add(obj, x, y, z, ry)   puts an object into the level and returns it
//   stations                [{ type, x, z, rig }] the cooking stations, left to right
//   holds                   how many places the 保温架 has (0..3)
//   lane                    from the middle of a station to the free strip in front of it (z)
//   spare                   null, or [x, z] of two free places: then the 保温架's row has no room for anything
//   play                    false on the title and menu picture (no level is being played)
// }
import { UPGRADE_LOOKS as hawker } from './upgrades-hawker.js';
import { UPGRADE_LOOKS as kopitiam } from './upgrades-kopitiam.js';
import { UPGRADE_LOOKS as daichow } from './upgrades-daichow.js';
import { UPGRADE_LOOKS as restaurant } from './upgrades-restaurant.js';

const LOOKS = { hawker, kopitiam, daichow, restaurant };

/** Builds everything the player owns in this venue. Returns { [upgradeId]: Object3D[] }. */
export function dressUpgrades(stageId, owned, env) {
  const built = {};
  for (const [id, build] of Object.entries(LOOKS[stageId] ?? {})) {
    if (owned[id] > 0) built[id] = (build(owned[id], env) ?? []).filter(Boolean);
  }
  return built;
}
