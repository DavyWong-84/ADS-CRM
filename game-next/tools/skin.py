"""The skin of the menus: carved frames, wood and old menu paper, drawn here and written into the head of src/ui/game.css.
   python3 -I tools/skin.py   (needs numpy and PIL). Everything is drawn by this file: nothing is taken from anywhere."""
import base64, io, re, sys, pathlib, urllib.parse
import numpy as np
from PIL import Image, ImageFilter
here = pathlib.Path(__file__).resolve().parent.parent / 'src/ui/game.css'
rng = np.random.default_rng(7)

def smooth(shape, cells, seed):                       # noise that repeats at the edges
    r = np.random.default_rng(seed); h, w = shape; gy, gx = cells
    g = r.random((gy, gx)); y = np.linspace(0, gy, h, endpoint=False); x = np.linspace(0, gx, w, endpoint=False)
    y0, x0 = y.astype(int), x.astype(int); fy, fx = y - y0, x - x0; fy, fx = fy*fy*(3-2*fy), fx*fx*(3-2*fx)
    a, b = g[y0][:, x0], g[y0][:, (x0+1) % gx]; c, d = g[(y0+1) % gy][:, x0], g[(y0+1) % gy][:, (x0+1) % gx]
    return (a*(1-fx)+b*fx)*(1-fy)[:, None] + (c*(1-fx)+d*fx)*fy[:, None]
def tile(rgb, light, q):
    im = np.clip(np.array(rgb)[None, None, :] * light[..., None], 0, 255).astype('uint8'); f = io.BytesIO()
    Image.fromarray(im).save(f, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
def paper(n=192):
    l = 1 + (smooth((n, n), (3, 3), 1)-.5)*.13 + (smooth((n, n), (12, 12), 2)-.5)*.06 + (smooth((n, n), (64, 20), 3)-.5)*.05
    return tile((238, 214, 166), l, 42)
def wood(rgb, n=192, planks=3):
    grain = smooth((n, n), (70, 3), 4)*.5 + smooth((n, n), (30, 2), 5)*.3 + smooth((n, n), (n//2, 5), 6)*.2
    y = np.arange(n)[:, None] % (n // planks); step = n // planks
    light = .9 + (grain-.5)*.42
    for i in range(planks): light[i*step:(i+1)*step] *= [1.0, .95, 1.04][i % 3]
    seam = np.where(y == 0, .58, np.where(y == 1, .74, np.where(y == 2, 1.13, 1.0))); return tile(rgb, light*seam, 46)

svg = lambda w, h, body: "url(\"data:image/svg+xml," + urllib.parse.quote(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'>{body}</svg>", safe=" =:/'(),;.-+*") + "\")"
def carved(x0, y0, x1, y1, r):                        # a plate whose corners are cut in round, as on an old shop sign
    return f'M{x0+r} {y0}H{x1-r}A{r} {r} 0 0 0 {x1} {y0+r}V{y1-r}A{r} {r} 0 0 0 {x1-r} {y1}H{x0+r}A{r} {r} 0 0 0 {x0} {y1-r}V{y0+r}A{r} {r} 0 0 0 {x0+r} {y0}Z'
grad = lambda i, *c: f"<linearGradient id='{i}' x2='0' y2='1'>" + ''.join(f"<stop offset='{k/(len(c)-1):.2f}' stop-color='{v}'/>" for k, v in enumerate(c)) + '</linearGradient>'
def plate(w, h, fill, edge, lip, line, r=4, deep=3, shine='.45', inner=3.4):
    b = h - 1 - deep
    return svg(w, h, grad('a', *fill) + f"<path d='{carved(1, 1+deep, w-1, h-1, r)}' fill='{lip}' stroke='{edge}' stroke-width='1.6'/>" + f"<path d='{carved(1, 1, w-1, b, r)}' fill='url(#a)' stroke='{edge}' stroke-width='1.6'/>"
      + f"<path d='{carved(inner, inner, w-inner, b-inner+1, r)}' fill='none' stroke='{line}'/>" + (f"<path d='M{r+3} 2.4H{w-r-3}' stroke='#fff' stroke-opacity='{shine}' stroke-width='1.2'/>" if shine else ''))
gem = lambda x, y, k, c='#FFD25A', e='#5A2A0C': f"<path d='M{x} {y-k}L{x+k} {y}L{x} {y+k}L{x-k} {y}Z' fill='{c}' stroke='{e}' stroke-width='1.2'/>"

out = {
  't-paper': f'url({paper()})', 't-wood': f'url({wood((168, 100, 54))})', 't-dark': f'url({wood((104, 54, 26))})',
  'f-card': plate(40, 40, ('#FFF4D6', '#F5DFAE'), '#6B3A16', '#A8743C', '#D8AE6C', deep=2.5, shine='.8'),
  'f-card-on': plate(40, 40, ('#FFF7DC', '#FFE09A'), '#8A1F10', '#8A1F10', '#E8562F', deep=2.5, shine='.8'),
  'f-card-off': plate(40, 40, ('#DCC196', '#CBAC7C'), '#6B4A26', '#8D6A3E', '#B8976A', deep=2.5, shine='.3'),
  'f-red': plate(40, 40, ('#E8502E', '#B92A18'), '#4E120A', '#7A160C', '#FFB45E'),
  'f-gold': plate(40, 40, ('#FFD65E', '#EBA32A'), '#5E3208', '#A8640F', '#FFF0B4'),
  'f-green': plate(40, 40, ('#5DB861', '#2F8A48'), '#143F20', '#1D5E31', '#C4F2A8'),
  'f-plain': plate(40, 40, ('#B9793E', '#8C5022'), '#40200A', '#5A2F10', '#E5B473'),
  'f-off': plate(40, 40, ('#A8957A', '#86745B'), '#43372A', '#5E4F3C', '#C6B599', shine='.25'),
  'f-tab': plate(40, 40, ('#6E3D1C', '#532A10'), '#2C1406', '#3A1C0A', '#8F5A2E', deep=2, shine='.12'),
  'f-tab-on': plate(40, 40, ('#FFC64E', '#E88A22'), '#5A2606', '#A8540F', '#FFF0B4', deep=2),
  'f-win': svg(80, 80, grad('a', '#A2602C', '#6E3A16') + "<path d='M2 2H78V78H2Z' fill='url(#a)' stroke='#2E1506' stroke-width='2'/><path d='M4.5 4.5H75.5V75.5H4.5Z' fill='none' stroke='#D99B55' stroke-opacity='.8'/><path d='M10 10H70V70H10Z' fill='#F1DAA8' stroke='#3A1B08' stroke-width='1.8'/><path d='M13 13H67V67H13Z' fill='none' stroke='#C89A58' stroke-opacity='.8'/>"
      + ''.join(f"<g transform='rotate({a} 40 40)'><path d='M1.5 1.5H25L20 9.5H9.5V20L1.5 25Z' fill='#F0B23C' stroke='#4A2208' stroke-width='1.5'/><path d='M3.5 3.5H21' stroke='#FFF0B0'/><circle cx='7' cy='7' r='2.1' fill='#FFF0B4' stroke='#8A5210' stroke-width='.8'/></g>" for a in (0, 90, 180, 270))),
  'f-sign': svg(90, 48, grad('a', '#C8301C', '#8C1810', '#A5210F') + grad('b', '#FFD768', '#B8741C') + "<path d='M0 0H90V48H0Z' fill='#3A1206'/><path d='M0 2H90V46H0Z' fill='url(#b)'/><path d='M0 5H90V43H0Z' fill='#3A1206'/><path d='M0 6H90V42H0Z' fill='url(#a)'/><path d='M0 9.5H90M0 38.5H90' stroke='#F2A24A' stroke-opacity='.55'/>"
      + ''.join(f"<g transform='{t}'><path d='M0 24L9 12V36Z' fill='url(#b)' stroke='#3A1206' stroke-width='1.2'/><path d='M13 24l4-5 4 5-4 5z' fill='none' stroke='#FFC765' stroke-width='1.2'/><path d='M23 24H28' stroke='#FFC765' stroke-opacity='.6'/></g>" for t in ('', 'translate(90 0) scale(-1 1)'))),
  'f-frame': svg(50, 50, grad('b', '#FFD768', '#B8741C') + "<path d='M3 3H47V47H3Z' fill='none' stroke='#35170A' stroke-width='6'/><path d='M3 3H47V47H3Z' fill='none' stroke='url(#b)' stroke-width='3'/>"
      + ''.join(f"<g transform='rotate({a} 25 25)'><path d='M.8 .8H11.5V5L8.5 8.5L5 11.5H.8Z' fill='#F0B23C' stroke='#35170A' stroke-width='1.4'/><circle cx='4.6' cy='4.6' r='1.5' fill='#FFF0B4' stroke='#8A5210' stroke-width='.7'/></g>" for a in (0, 90, 180, 270))),
  'f-stud': svg(34, 12, "<path d='M1 6H33' stroke='#4A2208' stroke-width='3'/><path d='M2 6H32' stroke='#F0B23C' stroke-width='1.4'/>" + gem(17, 6, 5)),
  'f-line': svg(44, 12, "<path d='M0 6L30 4.6V7.4Z' fill='#FFD27A' stroke='#4A2208' stroke-width='.8'/>" + gem(36, 6, 4.6)),
  'f-line-r': svg(44, 12, "<g transform='translate(44 0) scale(-1 1)'><path d='M0 6L30 4.6V7.4Z' fill='#FFD27A' stroke='#4A2208' stroke-width='.8'/>" + gem(36, 6, 4.6) + '</g>'),
  'f-bar': svg(30, 16, "<path d='M1 4L4 1H26L29 4V12L26 15H4L1 12Z' fill='#4A2610' stroke='#2C1406' stroke-width='1.6'/><path d='M4 3H26' stroke='#000' stroke-opacity='.35' stroke-width='1.6'/>"),
}
css = here.read_text(); block = '/*<skin (tools/skin.py)>*/\n:root { ' + '\n  '.join(f'--{k}: {v};' for k, v in out.items()) + ' }\n/*</skin>*/'
css = re.sub(r'/\*<skin.*?</skin>\*/', lambda _: block, css, flags=re.S) if '/*<skin' in css else block + '\n' + css
here.write_text(css); print({k: len(v) for k, v in out.items()}, len(css))
