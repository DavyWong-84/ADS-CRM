// 头像: the picture of the player at the top left of the home page. His own 头家, or a member of the staff he has had.
//   save.hero.face: null (the 头家 himself, as he is dressed) or { face, grade }
//   save.staff.met: [the best grade a person was ever had at, plus 1 (0: never)], by face, so that a picture is not
//   lost with the one who was merged away
// Pure rules on the save.
const PEOPLE = 18;           // staff.js FACES

/** Remembers a person (staff.js addMember). */
export function meet(save, { face, grade }) {
  const met = (save.staff.met ??= []), at = face;
  for (let i = 0; i < PEOPLE; i++) met[i] ??= 0;
  met[at] = Math.max(met[at], grade + 1);
}
/** Every picture he may use: [{ face, grade }], the rarest first. */
export function portraits(save) {
  for (const one of save.staff.list) meet(save, one);
  return (save.staff.met ?? []).map((best, face) => ({ face, grade: best - 1 })).filter(({ grade }) => grade >= 0).sort((a, b) => b.grade - a.grade || a.face - b.face);
}
/** Puts one on (null: the 头家 himself). A person is always shown at the best grade he was had at. */
export function choosePortrait(save, face) {
  const one = face === null ? null : portraits(save).find((other) => other.face === face);
  if (one === undefined) return { ok: false };
  save.hero.face = one;
  return { ok: true };
}
/** For the save that was read: nothing but whole numbers in their bounds. */
export const cleanFace = (raw) => (raw && Number.isInteger(raw.face) && Number.isInteger(raw.grade) && raw.face >= 0 && raw.face < PEOPLE && raw.grade >= 0 && raw.grade < 6 ? { face: raw.face, grade: raw.grade } : null);
export const cleanMet = (raw) => (Array.isArray(raw) ? raw.slice(0, PEOPLE).map((best) => (Number.isInteger(best) && best >= 0 && best <= 6 ? best : 0)) : []);
