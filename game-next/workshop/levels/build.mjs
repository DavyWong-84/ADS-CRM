// Writes the level tables of the four venues (LATER) and their story lines from levels.mjs. Stars: measured ones from stars.json when there, else as they were.
import fs from 'node:fs';
import { LEVELS } from './levels.mjs';
const G = new URL('../game/', import.meta.url).pathname, FILES = { hawker: 'data.js', kopitiam: 'data-kopitiam.js', daichow: 'data-daichow.js', restaurant: 'data-restaurant.js' };
const old = process.argv[2], measured = fs.existsSync(new URL('stars.json', import.meta.url)) ? JSON.parse(fs.readFileSync(new URL('stars.json', import.meta.url))) : {};
const { STORY } = await import(old + '/src/game/story.js');      // the lines as they were
let story = fs.readFileSync(G + 'src/game/story.js', 'utf8');
for (const [id, file] of Object.entries(FILES)) {
  const path = G + 'src/game/' + file, was = fs.readFileSync(old + '/src/game/' + file, 'utf8');
  const table = /const LATER = \[\n([\s\S]*?)\n\];/.exec(was)[1], rows = Function('return [' + table + ']')();
  const oldStory = STORY[id].levels, oldRow = new Map(rows.map((row, i) => [oldStory[10 + i][0], row]));
  const lines = LEVELS[id].slice(10).map(([name, , theme, dishes], i) => {
    const row = oldRow.get(name), use = dishes ?? row?.[2];
    if (!use) throw new Error(`${id} ${name}: no dishes`);
    const stars = measured[`${id}-${11 + i}`] ?? row?.[3] ?? rows.at(-1)[3];
    return `  ['${theme}', [${use.map((d) => `'${d}'`).join(', ')}], [${stars.join(', ')}]],`;
  });
  let now = fs.readFileSync(path, 'utf8');
  now = now.replace(/const LATER = \[\n[\s\S]*?\n\];/, () => `const LATER = [\n${lines.join('\n')}\n];`);
  if (measured[`${id}-1`]) for (let n = 1; n <= 10; n++) now = now.replace(new RegExp(`(id: '${id}-${n}',[\\s\\S]*?stars: )\\[[^\\]]*\\]`), (all, head) => `${head}[${measured[`${id}-${n}`].join(', ')}]`);
  fs.writeFileSync(path, now);
  // the story
  const quote = (text) => (text.includes("'") ? JSON.stringify(text) : `'${text}'`), ends = { hawker: [10, 25, 40], kopitiam: [20, 45, 75] }[id] ?? [30, 60, 90];
  const told = LEVELS[id].map(([name, line], i) => { const text = line || oldStory.find(([one]) => one === name)?.[1]; if (!text) throw new Error(`${id} ${name}: no line`);
    const round = [0, ...ends].indexOf(i); return `${round >= 0 && round < 3 ? `      // ${STORY[id].rounds[round].title}\n` : ''}      [${quote(name)}, ${quote(text)}],`; }).join('\n');
  const at = story.indexOf(`  ${id}: {`), from = story.indexOf('    levels: [\n', at), to = story.indexOf('\n    ],\n', from);
  story = story.slice(0, from) + '    levels: [\n' + told + story.slice(to);
}
fs.writeFileSync(G + 'src/game/story.js', story);
