#!/usr/bin/env node
// What nobody uses any more (only looks, changes nothing): exports that no other module and no tool names, local functions and constants that stand only once in their file,
// classes in the style sheets that no script ever writes, pictures and sounds that no file names.   node tools/unused.cjs [exports|locals|css|files]
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), only = process.argv[2];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const read = (f) => fs.readFileSync(f, 'utf8'), src = walk(path.join(ROOT, 'src')), js = src.filter((f) => f.endsWith('.js')), css = src.filter((f) => f.endsWith('.css')), tools = [...walk(path.join(ROOT, 'tools')), ...fs.readdirSync(path.join(ROOT, '..')).map((f) => path.join(ROOT, '..', f))].filter((f) => /\.(cjs|mjs|js|sh)$/.test(f));
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1'), texts = new Map(js.map((f) => [f, bare(read(f))])), rel = (f) => path.relative(ROOT, f), lib = new Set(js.filter((f) => /three|vendor|lib\//.test(rel(f))));
const count = (text, word) => (text.match(new RegExp(`(?<![\\w$])${word.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) ?? []).length, toolText = tools.filter((f) => f !== __filename).map(read).join('\n'), html = ['index.html'].map((f) => read(path.join(ROOT, f))).join('\n');
if (!only || only === 'exports') {
  console.log('== exports nobody imports (used: still used in the file itself; tool: a tool or test names it)');
  for (const [f, text] of texts) {
    if (lib.has(f) || /lang\/th\.js$/.test(f)) continue;
    const names = [...text.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((m) => m[1]);
    for (const m of text.matchAll(/export\s+const\s+[\w$]+[^;]*?;/gs)) for (const n of m[0].matchAll(/,\s*([A-Z_$][\w$]*)\s*=/g)) void n;
    for (const name of names) { if ([...texts].some(([g, other]) => g !== f && count(other, name))) continue; const own = count(text, name) - 1, tool = count(toolText, name) > 0; if (!own || !tool) console.log(`${rel(f)}: ${name}${own ? ' (used)' : ''}${tool ? ' (tool)' : ''}`); }
  }
}
if (!only || only === 'locals') {
  console.log('== names that stand only once in their file');
  for (const [f, text] of texts) { if (lib.has(f) || /lang\/th\.js$/.test(f)) continue; const seen = new Set(); for (const m of text.matchAll(/(?<!export\s)(?:^|[;{}\s])(?:function\*?|const|let|class)\s+([\w$]+)/g)) { if (seen.has(m[1])) continue; seen.add(m[1]); if (count(text, m[1]) === 1) console.log(`${rel(f)}: ${m[1]}`); }
    for (const m of text.matchAll(/import\s*\{([^}]+)\}/g)) for (const part of m[1].split(',')) { const name = part.trim().split(/\s+as\s+/).pop(); if (name && count(text, name) === 1) console.log(`${rel(f)}: import ${name}`); } }
}
if (!only || only === 'css') {
  console.log('== classes in the style sheets that no script names (built names like `is-${x}` are left out)');
  const all = [...texts.values()].join('\n') + html, built = [...all.matchAll(/([a-z][\w]*-+)\$\{/g)].map((m) => m[1]).concat([...all.matchAll(/'([a-z][\w-]*-)'\s*\+/g)].map((m) => m[1]), [...all.matchAll(/\s([a-z][\w-]*-)'\s*\+/g)].map((m) => m[1])), gone = {};
  for (const f of css) for (const m of bare(read(f)).replace(/url\([^)]*\)/g, '').matchAll(/\.([a-zA-Z][\w-]*)(?=[^{}]*\{)/g)) { const name = m[1]; if (all.includes(name) || built.some((b) => name.startsWith(b))) continue; (gone[name] ??= new Set()).add(path.basename(f)); }
  for (const [name, files] of Object.entries(gone)) console.log(`${name}  ${[...files].join(' ')}`);
}
if (!only || only === 'files') {
  console.log('== files in assets that no file names (by their whole name, or by a built one)');
  const all = [...texts.values(), ...css.map(read), html].join('\n');
  for (const f of walk(path.join(ROOT, 'assets'))) { const name = path.basename(f), stem = name.replace(/\.\w+$/, ''); if (all.includes(name) || all.includes(`'${stem}'`) || all.includes(`"${stem}"`) || all.includes(`/${stem}`)) continue; console.log(`${rel(f)} ${fs.statSync(f).size}`); }
}
