// The language of the game. The texts are written in Chinese where they are used; every other
// language is a table from those texts to its own (th.js: Thai; th-trial.js: what only the
// trial build says). A text without an entry stays Chinese: tools/langcheck.cjs finds it.
//
//   t('开档')             a fixed text
//   t`再抽 ${n} 个`        with values; its entry is '再抽 {0} 个': 'จับอีก {0} ถุง'
//   localize(TABLE)       a table of the game's data: its texts change in place with the language
//
// The first language is the phone's (index.html looks, so that the loading screen speaks it
// too); the player's own choice is kept in the save (settings.lang).

/** The languages by the name each gives itself, in the order they are offered. */
export const LANGUAGES = { zh: '中文', th: 'ไทย' };

const TABLES = { th: [() => import('./th.js')] };
/** The trial build adds the tables of its own texts. */
export function addTables(more) {
  for (const [lang, load] of Object.entries(more)) TABLES[lang].push(load);
}

// Thai letters come from the web like the Chinese display font: one with a hand-painted look for
// names and buttons, a plain one for sentences (index.html adds the same link for a Thai phone).
const FONTS = { th: 'https://fonts.googleapis.com/css2?family=Itim&family=Noto+Sans+Thai:wght@400..700&display=swap' };

// Words the browser's Thai dictionary does not know (borrowed ones, dishes): it would break a line
// in the middle of them. An invisible joiner at each | keeps them whole.
const WHOLE = {
  th: ['โก|ปี๊', 'ซัม|บัล', 'รี|โน|เวต', 'อัป|เกรด', 'แบะ|แซ', 'ซิ่ว|ท้อ', 'บัก|กุ๊ด|เต๋', 'ออ|ส่วน', 'ชา|ชัก', 'อั่ง|เปา', 'บา|ติก', 'ไฉ่|ซิง|เอี๊ย',
    'หมี่|เหลือง', 'ผัก|กาด', 'หอย|นางรม', 'พอ|ดี|เป๊ะ', 'ผัก|บุ้ง', 'ข้าว|สวย', 'ชั้น|อุ่น', 'ของ|ครบ'],
};
const JOINER = '\u2060';
function keepWhole(table, words = []) {
  for (const word of words) {
    const plain = word.replaceAll('|', ''), joined = word.replaceAll('|', JOINER);
    for (const key of Object.keys(table)) if (table[key].includes(plain)) table[key] = table[key].replaceAll(plain, joined);
  }
  return table;
}

const inPage = typeof document !== 'undefined';
const CHINESE = /[\u3400-\u9fff]/;
let lang = 'zh', texts = {};
const spots = [];            // every text of the localized tables: { holder, key, text }
const known = new WeakMap();     // a localized table -> its Chinese texts by field

export const language = () => lang;

/** The other languages than the one in use. */
export const otherLanguages = () => Object.keys(LANGUAGES).filter((id) => id !== lang);

/** What the phone speaks, or what the page began with: 'th' or 'zh'. */
export const firstLanguage = () => (inPage && document.documentElement.lang === 'th' ? 'th' : 'zh');

export function t(text, ...values) {
  if (typeof text === 'string') return texts[text] ?? text;
  const key = text.reduce((sum, part, i) => `${sum}{${i - 1}}${part}`);
  return (texts[key] ?? key).replace(/\{(\d)\}/g, (_, i) => values[i]);
}

/**
 * Makes the texts of a table follow the language. `except`: names of fields that stay Chinese
 * (what is painted on the shop's signs).
 */
export function localize(table, except = []) {
  if (known.has(table)) return table;
  const chinese = {};
  known.set(table, chinese);
  for (const key of Object.keys(table)) {
    const value = table[key];
    if (typeof value === 'string') {
      if (!CHINESE.test(value) || except.includes(key)) continue;
      spots.push({ holder: table, key, text: value });
      chinese[key] = value;
      table[key] = t(value);
    } else if (value && typeof value === 'object') localize(value, except);
  }
  return table;
}

/** The Chinese text of a field, whatever the language: for what is painted in the shop. */
export const inChinese = (table, key) => known.get(table)?.[key] ?? table[key];

// Vowels and tone marks above and below a Thai letter take no width of their own.
const letters = (text) => (lang === 'th' ? text.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\u2060]/g, '') : text).length;
/** A name that needs smaller letters on a tag. */
export const isLongName = (name) => letters(name) > (lang === 'th' ? 7 : 3);
/** About how wide a name is, given the width of one Chinese character. */
export const nameWidth = (name, character) => letters(name) * (lang === 'th' ? 0.55 : 1) * character;

function addFont(href) {
  if (href && !document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}

/** Switches every localized table; the screens have to be built anew after it. */
export async function setLanguage(next) {
  const id = LANGUAGES[next] ? next : 'zh';
  if (id !== lang) {
    const loaded = await Promise.all((TABLES[id] ?? []).map((load) => load()));
    lang = id;
    texts = keepWhole(Object.assign({}, ...loaded.map((table) => table.default)), WHOLE[id]);
    for (const { holder, key, text } of spots) holder[key] = t(text);
  }
  if (!inPage) return;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  addFont(FONTS[lang]);
  // the few texts that stand in index.html itself carry both languages
  for (const el of document.querySelectorAll('[data-zh]')) {
    if (el.dataset.label !== undefined) el.setAttribute('aria-label', el.dataset[lang]); else el.textContent = el.dataset[lang];
  }
}
