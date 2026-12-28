import sys,re,pathlib; sys.path.insert(0,'/tmp/claude-0/s/131350770848/scratchpad/key/pylib')
from fontTools import subset
src,game,out=sys.argv[1:4]
t=''.join(p.read_text() for p in pathlib.Path(game+'/src').rglob('*.js') if p.name!='th.js'); c=set(re.findall('[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]',t))|{chr(i) for i in range(32,127)}|set('·×–—…“”‘’•％＋−→›▶')
o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','tnum','palt']; o.hinting=False; o.desubroutinize=True; o.name_IDs=[0,1,2,13,14]
f=subset.load_font(src,o); s=subset.Subsetter(o); s.populate(unicodes=[ord(x) for x in c]); s.subset(f); subset.save_font(f,out,o); print(len(c),pathlib.Path(out).stat().st_size)
