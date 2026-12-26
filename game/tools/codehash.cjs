#!/usr/bin/env node
// What src/game/codes.js keeps in place of a gift code (礼包码).
//
//   node tools/codehash.cjs VIP-CODE [ANOTHER ...]
//
// Prints each code as the game compares it (capitals, no spaces or dashes) and its hash: the hash goes
// into a line of CODES in codes.js, the code itself is written nowhere in src/.
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const { normalize, hashOf, codePacks } = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'game', 'codes.js')).href);
  const words = process.argv.slice(2);
  if (!words.length) { console.log('usage: node tools/codehash.cjs CODE [CODE ...]'); process.exit(1); }
  for (const word of words) {
    const code = normalize(word);
    if (!code) { console.log(`${JSON.stringify(word)}: nothing is left of it`); continue; }
    console.log(`${code}   hash: '${hashOf(code)}'`);
  }
  console.log(`(${codePacks().length} code${codePacks().length === 1 ? '' : 's'} in the table: ${codePacks().map(({ id }) => id).join(', ')})`);
})();
