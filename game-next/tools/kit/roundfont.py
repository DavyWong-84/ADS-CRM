# roundfont.py <src.ttf> <game> <out.woff2> <weight name>: the letters of the game out of a rounded font (SIL OFL), under a name of our own as its licence asks of a changed one
import sys,re,pathlib; sys.path.insert(0,'/tmp/claude-0/s/131350770848/scratchpad/key/pylib')
from fontTools import subset
src,game,out,style=sys.argv[1:5]
t=''.join(p.read_text() for p in pathlib.Path(game+'/src').rglob('*.js') if p.name!='th.js'); c=set(re.findall('[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]',t))|{chr(i) for i in range(32,127)}|set('·×–—…“”‘’•％＋−→›▶')
o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','tnum']; o.hinting=False; o.desubroutinize=True; o.name_IDs=[0,1,2,13,14]; o.name_languages=[0x409]
f=subset.load_font(src,o); have=f.getBestCmap(); print('missing', ''.join(sorted(x for x in c if ord(x) not in have)), 'tnum' , 'tnum' in {r.FeatureTag for r in f['GSUB'].table.FeatureList.FeatureRecord})
s=subset.Subsetter(o); s.populate(unicodes=[ord(x) for x in c]); s.subset(f)
for n in f['name'].names:
    if n.nameID==1: n.string='TouJia Round'
    if n.nameID==2: n.string=style
print({n.nameID:str(n)[:120] for n in f['name'].names}); print('upm',f['head'].unitsPerEm,'asc',f['hhea'].ascent,f['hhea'].descent,f['hhea'].lineGap)
subset.save_font(f,out,o); print(len(c),pathlib.Path(out).stat().st_size)
