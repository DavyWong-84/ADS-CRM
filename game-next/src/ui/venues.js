// Which venues (stages) and levels the player may enter and whether the coins buy an
// upgrade there, worked out from the save and the data tables. The same rules as
// game/save.js, kept here because the overlay is only given `data` and the save object.
// `unlockAll` is the review switch in the settings: when it is on, everything counts as open.

import { stageOpen } from '../game/growth.js';
import { upgradesOn } from '../game/save.js';
import { t } from '../lang/lang.js';

/** Stage ids that exist in the data tables, in the order the player meets them. */
export function builtStageIds(data) {
  return data.STAGE_ORDER.filter((id) => data.STAGES[id]);
}

/** @returns {{stageId: string, stage: object, index: number}|null} */
export function stageOfLevel(data, levelId) {
  // 不打烊 (game/collection.js endlessLevel) comes after the venue's last level
  const endless = /^(.+)-endless$/.exec(levelId);
  if (endless) return { stageId: endless[1], stage: data.STAGES[endless[1]], index: data.STAGES[endless[1]].levels.length };
  for (const stageId of builtStageIds(data)) {
    const stage = data.STAGES[stageId];
    const index = stage.levels.findIndex((level) => level.id === levelId);
    if (index >= 0) return { stageId, stage, index };
  }
  return null;
}

export function starsIn(save, stage) {
  return stage.levels.reduce((sum, level) => sum + (save.stars[level.id] ?? 0), 0);
}

/**
 * Whether the shop has grown into a venue and, if it has an entry rule, how far the player is:
 * every level of the venue before it has to be played through (game/growth.js stageOpen).
 * @returns {{open: boolean, need: {stageId: string, name: string, levels: number, have: number}|null}}
 */
export function stageAccess(data, save, unlockAll, stageId) {
  const rule = data.STAGES[stageId].unlock;
  const from = rule && data.STAGES[rule.stage];
  if (!from) return { open: true, need: null };
  return {
    open: unlockAll || stageOpen(save, stageId, data),
    need: { stageId: rule.stage, name: from.name, levels: from.levels.length, have: from.levels.filter((level) => (save.stars[level.id] ?? 0) > 0).length },
  };
}

/** A level opens when the one before it has at least one star. */
export function levelOpen(save, unlockAll, stage, index) {
  return unlockAll || index === 0 || (save.stars[stage.levels[index - 1].id] ?? 0) >= 1;
}

/** True when the coins are enough for the next step of at least one of the venue's upgrades. */
export function canAffordUpgrade(data, save, stageId) {
  const bought = save.upgrades[stageId] ?? {};
  return upgradesOn(save, stageId, data).some((upgrade) => {
    const next = upgrade.levels[bought[upgrade.id] ?? 0];
    return next !== undefined && save.coins >= next.cost;
  });
}

/** What bought upgrades add to a dish's price in a venue (the rule of game/save.js computeLoadout). */
export function priceBonus(data, save, stageId, recipeId) {
  const bought = save.upgrades[stageId] ?? {};
  let bonus = 0;
  for (const upgrade of data.UPGRADES[stageId] ?? []) {
    const levels = Math.min(bought[upgrade.id] ?? 0, upgrade.levels.length);
    for (let i = 0; i < levels; i++) bonus += upgrade.levels[i].effect.priceAdd?.[recipeId] ?? 0;
  }
  return bonus;
}

/**
 * The furthest venue the player has opened or won a star in: its shop stands behind the
 * title and the map opens on it. Venues that only the review switch opens do not count.
 */
export function homeStageId(data, save) {
  return builtStageIds(data)
    .filter((id) => stageAccess(data, save, false, id).open || starsIn(save, data.STAGES[id]) > 0)
    .pop();
}

/**
 * How texts refer to one session of trade. Only the coffee shop (style 'day') trades by
 * day; the wok stalls ('night') and the restaurant ('hall') open in the evening.
 */
export function shiftWord(stage) {
  return stage.style === 'day' ? t('今天') : t('今晚');
}
