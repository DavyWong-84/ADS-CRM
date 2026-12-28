"""The skin of the menus: carved frames, drawn here and written into the head of src/ui/game.css.
   python3 -I tools/skin.py   Everything is drawn by this file: nothing is taken from anywhere."""
import re, pathlib, urllib.parse
here = pathlib.Path(__file__).resolve().parent.parent / 'src/ui/game.css'

svg = lambda w, h, body: "url(\"data:image/svg+xml," + urllib.parse.quote(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'>{body}</svg>", safe=" =:/'(),;.-+*") + "\")"
def carved(x0, y0, x1, y1, r):                        # a plate whose corners are cut in round, as on an old shop sign
    return f'M{x0+r} {y0}H{x1-r}A{r} {r} 0 0 0 {x1} {y0+r}V{y1-r}A{r} {r} 0 0 0 {x1-r} {y1}H{x0+r}A{r} {r} 0 0 0 {x0} {y1-r}V{y0+r}A{r} {r} 0 0 0 {x0+r} {y0}Z'
grad = lambda i, *c: f"<linearGradient id='{i}' x2='0' y2='1'>" + ''.join(f"<stop offset='{k/(len(c)-1):.2f}' stop-color='{v}'/>" for k, v in enumerate(c)) + '</linearGradient>'
def plate(w, h, fill, edge, lip, line, r=4, deep=3, shine='.45', inner=3.4):
    b = h - 1 - deep
    return svg(w, h, grad('a', *fill) + f"<path d='{carved(1, 1+deep, w-1, h-1, r)}' fill='{lip}' stroke='{edge}' stroke-width='1.6'/>" + f"<path d='{carved(1, 1, w-1, b, r)}' fill='url(#a)' stroke='{edge}' stroke-width='1.6'/>"
      + f"<path d='{carved(inner, inner, w-inner, b-inner+1, r)}' fill='none' stroke='{line}'/>" + (f"<path d='M{r+3} 2.4H{w-r-3}' stroke='#fff' stroke-opacity='{shine}' stroke-width='1.2'/>" if shine else ''))
gem = lambda x, y, k, c='#FFD25A', e='#5A2A0C': f"<path d='M{x} {y-k}L{x+k} {y}L{x} {y+k}L{x-k} {y}Z' fill='{c}' stroke='{e}' stroke-width='1.2'/>"

# only the settled colours of the game (neat.css): cream, white, orange-red, gold, green. No wood (Davy, 2026-12-28).
corner = lambda x: f"<path d='M1 1H{x}L{x-4} {x*.42:.1f}H{x*.42:.1f}V{x-4}L1 {x}Z' fill='#FFD877' stroke='#E2B84E' stroke-width='1.2'/>"
out = {
  'f-card': plate(40, 40, ('#FFFFFF', '#FFFDF8'), '#DCCDB4', '#DCCDB4', '#F3EADA', deep=2.5, shine=''),
  'f-card-on': plate(40, 40, ('#FFFFFF', '#FFF1EA'), '#E85630', '#E85630', '#FDD3C2', deep=2.5, shine=''),
  'f-card-off': plate(40, 40, ('#F1EADC', '#ECE3D2'), '#DCCDB4', '#DCCDB4', '#E7DDCA', deep=2.5, shine=''),
  'f-red': plate(40, 40, ('#F47B4A', '#E85630'), '#B93D1A', '#B93D1A', '#FFB48F', shine='.5'),
  # the one big key of the home page: a gold frame, and in it a thick plate that catches the light
  'f-go': svg(60, 60, grad('a', '#FFF1BE', '#FFD877', '#E2A83A') + grad('b', '#FF9A5E', '#F2683A', '#DE4A22') + f"<path d='{carved(1.2, 6, 58.8, 58.8, 7)}' fill='#A8741C' stroke='#6B4700' stroke-width='1.6'/><path d='{carved(1.2, 1.2, 58.8, 53, 7)}' fill='url(#a)' stroke='#6B4700' stroke-width='1.6'/><path d='{carved(4, 3.6, 56, 50.4, 5.4)}' fill='none' stroke='#FFF9E2' stroke-width='1.2'/><path d='{carved(7, 6.6, 53, 47.6, 5)}' fill='#8E2A0E'/><path d='{carved(8.2, 8, 51.8, 44.6, 4.6)}' fill='url(#b)'/><path d='{carved(10.4, 10, 49.6, 42.6, 3.6)}' fill='none' stroke='#FFC39C' stroke-opacity='.75' stroke-width='1.1'/>"),
  'f-gold': plate(40, 40, ('#FFE8A8', '#FFD877'), '#E2B84E', '#E2B84E', '#FFF6D8', shine='.8'),
  'f-green': plate(40, 40, ('#53C78F', '#2FA36D'), '#1F8A58', '#1F8A58', '#B9EBD2', shine='.5'),
  'f-plain': plate(40, 40, ('#FFFFFF', '#FBF6EC'), '#DCCDB4', '#DCCDB4', '#F1EADC', shine=''),
  'f-off': plate(40, 40, ('#EFE7D8', '#E7DDCA'), '#D3C4A9', '#D3C4A9', '#F5F0E6', shine=''),
  'f-tab': plate(40, 40, ('#EFE7D8', '#E9DFCD'), '#DCCDB4', '#DCCDB4', '#F5F0E6', deep=2, shine=''),
  'f-tab-on': plate(40, 40, ('#FFFFFF', '#FFF6EF'), '#E85630', '#E85630', '#FDD3C2', deep=2, shine=''),
  'f-win': svg(80, 80, "<path d='M2 2H78V78H2Z' fill='#fff' stroke='#DCCDB4' stroke-width='2'/><path d='M8 8H72V72H8Z' fill='#F5F0E6' stroke='#E7DDCA' stroke-width='1.6'/>" + ''.join(f"<g transform='rotate({a} 40 40)'>{corner(21)}</g>" for a in (0, 90, 180, 270))),
  'f-sign': svg(90, 48, "<path d='M0 0H90V48H0Z' fill='#E2B84E'/><path d='M0 1.5H90V46.5H0Z' fill='#FFD877'/><path d='M0 4H90V44H0Z' fill='#fff'/><path d='M0 7.5H90M0 40.5H90' stroke='#F1E2BF'/>"
      + ''.join(f"<g transform='{t}'><path d='M0 24L9 12V36Z' fill='#FFD877' stroke='#E2B84E' stroke-width='1.2'/>{gem(17, 24, 4.4, '#FFD877', '#E2B84E')}<path d='M24 24H29' stroke='#E2B84E'/></g>" for t in ('', 'translate(90 0) scale(-1 1)'))),
  'f-frame': svg(50, 50, "<path d='M3 3H47V47H3Z' fill='none' stroke='#fff' stroke-width='6'/><path d='M.7 .7H49.3V49.3H.7Z' fill='none' stroke='#DCCDB4' stroke-width='1.4'/><path d='M6 6H44V44H6Z' fill='none' stroke='#E2B84E' stroke-width='1.4'/>" + ''.join(f"<g transform='rotate({a} 25 25)'>{corner(12)}</g>" for a in (0, 90, 180, 270))),
  'f-stud': svg(34, 12, "<path d='M2 6H32' stroke='#E2B84E' stroke-width='1.6'/>" + gem(17, 6, 5, '#FFD877', '#E2B84E')),
  'f-line': svg(44, 12, "<path d='M0 6L30 4.6V7.4Z' fill='#E2B84E'/>" + gem(36, 6, 4.6, '#FFD877', '#E2B84E')),
  'f-line-r': svg(44, 12, "<g transform='translate(44 0) scale(-1 1)'><path d='M0 6L30 4.6V7.4Z' fill='#E2B84E'/>" + gem(36, 6, 4.6, '#FFD877', '#E2B84E') + '</g>'),
}
css = here.read_text(); block = '/*<skin (tools/skin.py)>*/\n:root { ' + '\n  '.join(f'--{k}: {v};' for k, v in out.items()) + ' }\n/*</skin>*/'
css = re.sub(r'/\*<skin.*?</skin>\*/', lambda _: block, css, flags=re.S) if '/*<skin' in css else block + '\n' + css
here.write_text(css); print({k: len(v) for k, v in out.items()}, len(css))
