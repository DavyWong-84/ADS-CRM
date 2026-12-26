// Gives the game its 版本 (shown at the foot of the settings page): the day of the update in
// Malaysia time and the running number of that day's update, written into src/version.js.
//   node tools/stamp.cjs          run once before every update of the links
//   node tools/stamp.cjs --show   only say what it is now
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'version.js');
const was = fs.existsSync(file) ? /VERSION = '([\d.]+)-(\d+)'/.exec(fs.readFileSync(file, 'utf8')) : null;
if (process.argv.includes('--show')) { console.log(was ? `${was[1]}-${was[2]}` : 'none'); process.exit(0); }

const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '.');
const version = `${day}-${was && was[1] === day ? Number(was[2]) + 1 : 1}`;
fs.writeFileSync(file, `// What the settings page shows as 版本: the day of the update (Malaysia time) and its number on that day.
// Written by tools/stamp.cjs before every update of the links, never by hand.
export const VERSION = '${version}';
`);
console.log(version);
