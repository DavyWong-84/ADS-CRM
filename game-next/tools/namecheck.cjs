// Names that are asked of the parts of plus.js but are not there: `plus.x.y`, and what is taken out with
// `const { a, b } = plus.x`. Such a slip only shows when that line runs. node tools/namecheck.cjs
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src');
const files = []; (function walk(dir) { for (const name of fs.readdirSync(dir)) { const at = path.join(dir, name); if (fs.statSync(at).isDirectory()) walk(at); else if (name.endsWith('.js')) files.push(at); } })(SRC);
(async () => {
  let bad = 0; const cache = new Map();
  const text = fs.readFileSync(path.join(SRC, 'plus.js'), 'utf8'), spaces = new Map(), own = new Set();
  for (const [, name, from] of text.matchAll(/(?:import|export) \* as (\w+) from '([^']+)'/g)) spaces.set(name, path.join(SRC, from));
  for (const [, list] of text.matchAll(/export\s*\{([^}]*)\}/g)) for (const one of list.split(',')) { const name = one.trim().split(/\s+as\s+/).at(-1); if (name) own.add(name); }
  for (const [, name] of text.matchAll(/export (?:const|function|async function|let) (\w+)/g)) own.add(name);
  const has = async (space, name) => {
    if (!spaces.has(space)) return true;
    if (!cache.has(space)) cache.set(space, await import(pathToFileURL(spaces.get(space)).href).catch(() => null));
    const it = cache.get(space); return !it || name in it;
  };
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''), say = (what) => { bad++; console.log(`${path.relative(ROOT, file)}: ${what}`); };
    for (const [, first, second] of code.matchAll(/\bplus\.(\w+)(?:\.(\w+))?/g)) {
      if (first === 'js') continue;
      if (!own.has(first) && !spaces.has(first)) say(`plus.${first} is not there`); else if (second && !(await has(first, second))) say(`plus.${first}.${second} is not there`);
    }
    const under = new Map();         // const { hero, staff } = plus: `hero.x` afterwards
    for (const [, list] of code.matchAll(/\{([^{}]*)\}\s*=\s*plus\b(?!\.)/g)) for (const one of list.split(',')) { const [name, as = name] = one.trim().split(/\s*:\s*/); if (!name) continue; if (!own.has(name) && !spaces.has(name)) say(`{ ${name} } = plus is not there`); else if (spaces.has(name)) under.set(as, name); }
    for (const [, list, space] of code.matchAll(/\{([^{}]*)\}\s*=\s*plus\.(\w+)(?![\w.(])/g)) for (const one of list.split(',')) { const name = one.trim().split(/\s*[:=]\s*/)[0]; if (name && !(await has(space, name))) say(`{ ${name} } = plus.${space} is not there`); }
    for (const [as, space] of under) for (const [, name] of code.matchAll(new RegExp(`(?<![\\w.'])${as}\\.(\\w+)`, 'g'))) if (!(await has(space, name))) say(`${as}.${name} (plus.${space}) is not there`);
  }
  console.log(bad ? `${bad} names that are not there` : 'every name is there'); process.exit(bad ? 1 : 0);
})();
