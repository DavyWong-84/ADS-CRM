// Which venues (stages) and levels the player may enter, worked out from the save and the
// data tables. The same rules as game/save.js, kept here because the overlay is only given
// `data` and the save object. `unlockAll` is the review switch in the settings: when it is
// on, everything counts as open.

/** Stage ids that exist in the data tables, in the order the player meets them. */
export function builtStageIds(data) {
  return data.STAGE_ORDER.filter((id) => data.STAGES[id]);
}

/** @returns {{stageId: string, stage: object, index: number}|null} */
export function stageOfLevel(data, levelId) {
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
 * Whether a venue is open and, if it has an entry rule, what the rule asks for.
 * @returns {{open: boolean, need: {stageId: string, name: string, stars: number, have: number}|null}}
 */
export function stageAccess(data, save, unlockAll, stageId) {
  const rule = data.STAGES[stageId].unlock;
  const from = rule && data.STAGES[rule.stage];
  if (!from) return { open: true, need: null };
  const have = starsIn(save, from);
  return {
    open: unlockAll || have >= rule.stars,
    need: { stageId: rule.stage, name: from.name, stars: rule.stars, have: Math.min(have, rule.stars) },
  };
}

/** A level opens when the one before it has at least one star. */
export function levelOpen(save, unlockAll, stage, index) {
  return unlockAll || index === 0 || (save.stars[stage.levels[index - 1].id] ?? 0) >= 1;
}

/** How texts refer to one session of trade: the wok stall opens at night, the coffee shop by day. */
export function shiftWord(stage) {
  return stage.style === 'night' ? '今晚' : '今天';
}
