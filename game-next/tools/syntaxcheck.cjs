#!/usr/bin/env node
// Syntax-check every source file as an ES module, and the module scripts inside the pages.
//
//   node tools/syntaxcheck.cjs
//
// `node --check file.js` is not enough here: without a package.json that says "module" it
// reads a .js file as a classic script first and can let a broken module through. Each
// file is therefore copied to a temporary .mjs and checked there. Exit code 1 on an error.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-syntax-'));
const probe = path.join(tmp, 'probe.mjs');
let checked = 0, bad = 0;

function check(label, code) {
  fs.writeFileSync(probe, code);
  const run = spawnSync(process.execPath, ['--check', probe], { encoding: 'utf8' });
  checked++;
  if (run.status === 0) return;
  bad++;
  console.error(`SYNTAX ERROR in ${label}\n${run.stderr.split('\n').slice(0, 6).join('\n')}\n`);
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.js')) check(path.relative(ROOT, full), fs.readFileSync(full, 'utf8'));
  }
}

// every glyph that is asked for by name must be drawn in src/ui/dom.js
const drawn = new Set([.../const GLYPHS = \{([\s\S]*?)\n\};/.exec(fs.readFileSync(path.join(ROOT, 'src/ui/dom.js'), 'utf8'))[1].matchAll(/^  (\w+): \{/gm)].map((m) => m[1]));
function glyphs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { glyphs(full); continue; }
    if (!entry.name.endsWith('.js')) continue;
    for (const [, name] of fs.readFileSync(full, 'utf8').matchAll(/(?:\bglyph\(|\biconButton\(|settingSwitch\('\w+', |settingToggle\('\w+', |variant: '\w+', icon: )'(\w+)'/g)) {
      if (!drawn.has(name)) { bad++; console.error(`NO SUCH GLYPH '${name}' in ${path.relative(ROOT, full)}`); }
    }
  }
}
glyphs(path.join(ROOT, 'src'));

walk(path.join(ROOT, 'src'));
const pages = ['index.html', ...fs.readdirSync(path.join(ROOT, 'dev')).filter((name) => name.endsWith('.html')).map((name) => `dev/${name}`)];
for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  let i = 0;
  for (const match of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) check(`${page} (module script ${++i})`, match[1]);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} of ${checked} failed` : `${checked} modules parse`);
process.exit(bad ? 1 : 0);
