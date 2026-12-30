#!/usr/bin/env node
// Every text of the game against the tables of the other languages (src/lang).
//
//   node tools/langcheck.cjs              what is missing, left over or out of shape; exit code 1
//   node tools/langcheck.cjs --list FILE  writes all texts as JSON: [{ text, at: ['file:line'], line }]
//
// A text is what stands in t('…'), t`…` or a table given to localize(): the game's data tables
// and the small ones in the UI. Checked for each: an entry, the same values {0} {1} …, no
// Chinese left in it. Also reported: Chinese in the UI that goes through none of these.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
let ts;
try { ts = require('typescript'); } catch { ts = require('/opt/node-tools/node_modules/typescript'); }

const ROOT = path.resolve(__dirname, '..');
const CHINESE = /[\u3000-\u303f\u3400-\u9fff\uff01-\uff5e]/, HAN = /[\u3400-\u9fff]/;
const DATA = ['src/game/data.js', 'src/game/lane-data.js', 'src/game/data-kopitiam.js', 'src/game/data-daichow.js', 'src/game/data-restaurant.js', 'src/art/front/names.js', 'src/game/foes.js', 'src/game/guard-grow.js', 'src/game/growth.js', 'src/game/powers.js', 'src/game/hero.js', 'src/game/foodcourt.js', 'src/game/daily.js', 'src/game/rounds.js', 'src/game/coming.js', 'src/game/staff.js', 'src/game/gems.js', 'src/game/story.js', 'src/game/boss.js', 'src/game/layouts.js', 'src/game/guard-data.js', 'src/game/happenings.js', 'src/game/fests.js', 'src/game/fitout.js', 'src/game/dishup.js', 'src/game/deeds.js', 'src/game/meals.js', 'src/game/coinrun.js'];
const UI = ['src/main.js', 'src/game/dishlesson.js', 'src/game/might.js', 'src/game/strength.js', ...fs.readdirSync(path.join(ROOT, 'src/ui')).filter((f) => f.endsWith('.js')).map((f) => 'src/ui/' + f)];
// what the shop has painted on its signs stays Chinese (main.js PAINTED; the 福 on the bag)
// and 万, 亿 shorten numbers in Chinese only (ui/lifeparts.js big)
// a list of words in both languages (ui/feats.js KEYS) needs no other
const PAINTED_FIELD = 'sign', PAINTED = ['福', '万', '亿'];

const found = new Map(), loose = [];
function add(text, file, node, source) {
  const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const one = found.get(text) ?? { text, at: [], line: source.text.split('\n')[line - 1].trim().slice(0, 260) };
  one.at.push(`${file}:${line}`);
  found.set(text, one);
}

for (const file of new Set([...DATA, ...UI])) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(ROOT, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const isData = DATA.includes(file);
  (function visit(node, inTable) {
    if (ts.isTaggedTemplateExpression(node) && node.tag.getText() === 't') {
      const { template } = node;
      add(ts.isNoSubstitutionTemplateLiteral(template) ? template.text
        : template.head.text + template.templateSpans.map((span, i) => `{${i}}${span.literal.text}`).join(''), file, node, source);
      ts.forEachChild(template, (child) => visit(child, inTable));
      return;
    }
    if (ts.isCallExpression(node) && node.expression.getText() === 't' && node.arguments.length === 1 && ts.isStringLiteralLike(node.arguments[0])) {
      add(node.arguments[0].text, file, node, source);
      return;
    }
    const table = inTable || (ts.isCallExpression(node) && node.expression.getText() === 'localize');
    if (ts.isStringLiteralLike(node) && HAN.test(node.text) && !PAINTED.includes(node.text)) {
      const field = ts.isPropertyAssignment(node.parent) ? node.parent.name.getText() : '';
      if (field === PAINTED_FIELD) return;
      if (table || isData) add(node.text, file, node, source); else if (!/[\u0e00-\u0e7f]/.test(node.text)) loose.push(`${file}: ${node.text.slice(0, 600)}`);
    }
    if (ts.isTemplateExpression(node) && HAN.test(node.head.text + node.templateSpans.map((span) => span.literal.text).join('')) && !PAINTED.some((sign) => node.getText().includes(`>${sign}<`))) {
      loose.push(`${file}: ${node.getText().slice(0, 80)}`);
    }
    ts.forEachChild(node, (child) => visit(child, table));
  })(source, false);
}

const listAt = process.argv.indexOf('--list');
if (listAt > 0) {
  fs.writeFileSync(process.argv[listAt + 1], JSON.stringify([...found.values()], null, 1));
  console.log(`${found.size} texts`);
  loose.forEach((one) => console.log('not translatable: ' + one));
  process.exit(0);
}

(async () => {
  let bad = loose.length;
  loose.forEach((one) => console.log('not translatable: ' + one));
  for (const name of ['th']) {
    const { default: table } = await import(pathToFileURL(path.join(ROOT, 'src/lang', name + '.js')));
    const values = (text) => (text.match(/\{\d\}/g) ?? []).sort().join();
    const say = (what, text) => { bad++; if (bad <= 2000) console.log(`${name}: ${what}: ${text}`); };
    for (const one of found.values()) {
      const own = table[one.text];
      if (own === undefined) say('no entry', `${one.text}   (${one.at[0]})`);
      else if (values(own) !== values(one.text)) say('other values', `${one.text} -> ${own}`);
      else if (CHINESE.test(own)) say('Chinese left', `${one.text} -> ${own}`);
    }
    for (const text of Object.keys(table)) if (!found.has(text)) say('nobody says this', text);
  }
  console.log(bad ? `${bad} to put right` : `${found.size} texts, all there`);
  process.exit(bad ? 1 : 0);
})();
