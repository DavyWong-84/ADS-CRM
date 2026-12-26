import re
def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:90])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
# parts: the bar with a ! and the window behind it
sub('src/ui/parts.js',[
("""/** The top bar of a sheet: back arrow, title, and one optional thing on the right. */
export function sheetBar(titleText, onBack, right = null) {
  return h('header', { class: 'tk-bar' },
    iconButton('back', t('返回'), onBack),
    h('h2', { class: 'tk-bar__title' }, titleText),
""","""/**
 * The top bar of a sheet: back arrow, title, and one optional thing on the right.
 * `info`: what explains this page, as nodes; it waits behind a 「！」 beside the title.
 */
export function sheetBar(titleText, onBack, right = null, info = null) {
  return h('header', { class: 'tk-bar' },
    iconButton('back', t('返回'), onBack),
    h('h2', { class: 'tk-bar__title' }, titleText),
    info && h('button', { class: 'tk-info tk-on', type: 'button', 'aria-label': t`${titleText}：说明`, onclick: (event) => infoWindow(event.currentTarget.closest('.tk-sheet, .tk-screen'), titleText, info()) }, '!'),
"""),
])
s=open('src/ui/parts.js',encoding='utf-8').read()
s+="""
/** A paper note over a sheet or a screen, with what a 「！」 has to say. A tap beside it or on the cross puts it away. */
export function infoWindow(host, titleText, content) {
  const close = () => box.remove();
  const box = h('div', { class: 'tk-note-over', onclick: (event) => { if (event.target === box) close(); } },
    h('div', { class: 'tk-notewin', role: 'dialog', 'aria-modal': 'true', 'aria-label': titleText },
      h('header', null, h('h3', null, titleText), h('button', { class: 'tk-notewin__close tk-on', type: 'button', 'aria-label': t('关闭'), onclick: close }, glyph('cross'))),
      h('div', { class: 'tk-notewin__in' }, content)));
  host.querySelector(':scope > .tk-note-over')?.remove();
  host.append(box);
}
"""
open('src/ui/parts.js','w',encoding='utf-8').write(s)
# collection.js: the bag sheet leaves
p='src/ui/collection.js'; s=open(p,encoding='utf-8').read()
a=s.index("  /* ================================================================== 福袋 */"); b=s.index("  /* ================================================================== 收藏 */")
s=s[:a]+s[b:]
s=s.replace("\nfunction words(text) {","\nexport function words(text) {").replace("\nfunction sparks(host","\nexport function sparks(host").replace("  return { bag, album };","  return { album };")
open(p,'w',encoding='utf-8').write(s)
sub('src/ui/ui.js',[("'settings', 'bag', 'album'","'settings', 'draw', 'album'")])
sub('src/plus.js',[("export { createCollection } from './ui/collection.js';","export { createCollection } from './ui/collection.js';\nexport { createDraw } from './ui/drawsheet.js';")])
s=open('src/plus.js',encoding='utf-8').read(); s=s.replace("'./ui/staff.css',","'./ui/staff.css', './ui/draw.css',"); open('src/plus.js','w',encoding='utf-8').write(s)
