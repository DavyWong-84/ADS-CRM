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
  // a helper that is used but was never brought in: the page stays empty when that line runs
  let Linter = null; try { ({ Linter } = require('eslint')); } catch { console.log('(eslint is not here: names used without an import are not checked)'); }
  if (Linter) {
    const linter = new Linter(), known = Object.fromEntries('window document navigator location localStorage sessionStorage history screen performance console fetch URL URLSearchParams Blob File FileReader Image Audio AudioContext OfflineAudioContext Worker self globalThis postMessage setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback queueMicrotask structuredClone getComputedStyle matchMedia devicePixelRatio innerWidth innerHeight addEventListener removeEventListener dispatchEvent Event CustomEvent PointerEvent MouseEvent KeyboardEvent HTMLElement Element Node CSS FontFace ResizeObserver IntersectionObserver MutationObserver ImageData ImageBitmap createImageBitmap OffscreenCanvas Path2D DOMMatrix DOMParser XMLSerializer btoa atob TextEncoder TextDecoder AbortController crypto alert confirm prompt open close caches Response Request Headers visualViewport webkitAudioContext CanvasRenderingContext2D HTMLCanvasElement HTMLImageElement SVGElement scrollTo process'.split(' ').map((name) => [name, 'readonly']));
    for (const file of files) for (const m of linter.verify(fs.readFileSync(file, 'utf8'), { languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: known }, linterOptions: { reportUnusedDisableDirectives: 'off' }, rules: { 'no-undef': 2, 'no-const-assign': 2, 'no-dupe-keys': 2 } })) { bad++; console.log(`${path.relative(ROOT, file)}:${m.line}: ${m.message}`); }
  }
  console.log(bad ? `${bad} names that are not there` : 'every name is there'); process.exit(bad ? 1 : 0);
})();
