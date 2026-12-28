#!/usr/bin/env node
// pillcheck.cjs: finds what looks like a pill on a page: words in a box with a ground of its own whose corners are round
// for a third of its height or more. Used inside a page: `require('./pillcheck.cjs')(page)` gives the list, [] is good.
module.exports = (page) => page.evaluate(() => {
  const found = [], clear = (c) => /^rgba\(.*, 0\)$|^transparent$/.test(c);
  for (const el of document.querySelectorAll('.is-game *')) {
    if (el.closest('svg') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1) && !(el.childElementCount && el.innerText?.trim().length > 1 && el.clientHeight < 48)) continue;
    const s = getComputedStyle(el), box = el.getBoundingClientRect(), r = parseFloat(s.borderTopLeftRadius) || 0, share = s.borderTopLeftRadius.endsWith('%') ? r / 100 : r / box.height;
    if (box.width < 12 || box.height < 10 || box.bottom < 0 || box.top > innerHeight || share < 0.3) continue;
    if (clear(s.backgroundColor) && s.backgroundImage === 'none' && s.boxShadow === 'none' && !parseFloat(s.borderTopWidth)) continue;
    found.push(`${el.className || el.tagName}: “${el.innerText.trim().slice(0, 16)}” ${Math.round(box.width)}x${Math.round(box.height)} r${s.borderTopLeftRadius}`);
  }
  return [...new Set(found)];
});
