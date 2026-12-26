// Packs the game for the links: the ~170 program files of src/ become one, the ~25 style sheets one.
// A phone then asks for a handful of files instead of a chain of them, and a version of the page stays
// under the 512 files a link may hold. The sources stay as they are; only the copy in <out> is packed.
//   node tools/pack.cjs <game folder> <out folder>        (needs esbuild: ESBUILD=<folder of node_modules/esbuild>)
const fs = require('fs');
const path = require('path');
const esbuild = require(process.env.ESBUILD || 'esbuild');

const [root, out] = process.argv.slice(2).map((p) => path.resolve(p));
if (!root || !out || out === root || root.startsWith(out + path.sep)) { console.error('usage: node tools/pack.cjs <game folder> <out folder>'); process.exit(2); }
const src = path.join(root, 'src');
const once = (text, was, now, file) => {
  if (text.split(was).length !== 2) throw new Error(`${file}: expected once: ${was}`);
  return text.replace(was, () => now);
};

// the order the page adds them in: ui.css, myshop.css, then STYLES of plus.js
const plus = fs.readFileSync(path.join(src, 'plus.js'), 'utf8');
const list = /export const STYLES = \[([^\]]*)\]/.exec(plus)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
const sheets = ['./ui/ui.css', './ui/myshop.css', ...list];
for (const file of sheets) if (path.dirname(file) !== './ui') throw new Error(`${file}: a style sheet outside src/ui would lose its pictures`);
const all = fs.readdirSync(path.join(src, 'ui')).filter((f) => f.endsWith('.css'));
const missed = all.filter((f) => !sheets.includes(`./ui/${f}`));
if (missed.length) throw new Error(`style sheets nobody loads: ${missed}`);

const plugin = {
  name: 'where-files-are',
  setup(build) {
    build.onLoad({ filter: /\.js$/ }, ({ path: file }) => {
      const rel = path.relative(src, file).split(path.sep).join('/');
      if (rel.startsWith('..')) return null;
      let text = fs.readFileSync(file, 'utf8');
      if (rel === 'plus.js') text = text.replace(/export const STYLES = .*;/, 'export const STYLES = [];');
      if (rel === 'ui/ui.js') text = once(text, "loadSheet(new URL('./myshop.css', import.meta.url).href), ", '', rel);
      // a file's own address, seen from src/main.js where everything now is
      if (rel.includes('/')) text = text.replace(/import\.meta\.url/g, `new URL('./${rel}', import.meta.url).href`);
      return { contents: text, loader: 'js' };
    });
  },
};

fs.rmSync(path.join(out, 'src'), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'src', 'ui'), { recursive: true });
esbuild.build({
  entryPoints: [path.join(src, 'main.js')], outdir: path.join(out, 'src'), bundle: true, splitting: true, format: 'esm',
  target: 'es2022', minify: true, charset: 'utf8', chunkNames: '[name]', legalComments: 'none', logLevel: 'warning', plugins: [plugin],
}).then(async () => {
  const css = await esbuild.transform(sheets.map((f) => fs.readFileSync(path.join(src, f), 'utf8')).join('\n'), { loader: 'css', minify: true, charset: 'utf8', target: ['chrome111', 'safari16.4'] });
  if (/@import/.test(css.code)) throw new Error('an @import inside a style sheet');
  fs.writeFileSync(path.join(out, 'src', 'ui', 'ui.css'), css.code);
  const made = [];
  (function walk(dir) { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p); else made.push(`${path.relative(out, p)} ${Math.round(fs.statSync(p).size / 1024)} KB`); } })(path.join(out, 'src'));
  console.log(`[pack] ${made.join(', ')}`);
}).catch((e) => { console.error(e.message || e); process.exit(1); });
