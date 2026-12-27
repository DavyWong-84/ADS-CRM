# python3 glyphs.py out.json : the outlines of the sign's words, shaped, from the open fonts (OFL) in fonts/
import sys,json,glob,re; sys.path.insert(0,'/tmp/claude-0/s/131350770848/scratchpad/key/pylib')
from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen; import uharfbuzz as hb, io
F='/tmp/claude-0/s/131350770848/scratchpad/key/fonts/'
def slices(pat): return [TTFont(f) for f in sorted(glob.glob(F+pat))]
def pen(font,name):
    gs=font.getGlyphSet(); p=DecomposingRecordingPen(gs); gs[name].draw(p); return p.value
def flat(ops,dx,dy,k):
    """contours as lists of points; curves cut into short pieces"""
    out=[]; cur=[]
    def q(a,b,c,n=8): return [((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]) for t in [(i+1)/n for i in range(n)]]
    def cu(a,b,c,d,n=10): return [((1-t)**3*a[0]+3*t*(1-t)**2*b[0]+3*t*t*(1-t)*c[0]+t**3*d[0],(1-t)**3*a[1]+3*t*(1-t)**2*b[1]+3*t*t*(1-t)*c[1]+t**3*d[1]) for t in [(i+1)/n for i in range(n)]]
    for op,a in ops:
        if op=='moveTo': cur=[a[0]]
        elif op=='lineTo': cur.append(a[0])
        elif op=='qCurveTo':
            pts=list(a); 
            if pts[-1] is None: pts=pts[:-1]; s=((pts[-1][0]+pts[0][0])/2,(pts[-1][1]+pts[0][1])/2); cur=[s]; pts.append(s)
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((c[0]+pts[i+1][0])/2,(c[1]+pts[i+1][1])/2); cur+=q(cur[-1],c,e)
        elif op=='curveTo': cur+=cu(cur[-1],*a)
        elif op in('closePath','endPath'):
            if len(cur)>2: out.append([((x*k)+dx,(y*k)+dy) for x,y in cur])
            cur=[]
    return out
def han(text,pat):
    fs=slices(pat); res=[]; x=0
    for ch in text:
        f=next(f for f in fs if ord(ch) in f.getBestCmap()); k=1/f['head'].unitsPerEm; n=f.getBestCmap()[ord(ch)]; res.append(flat(pen(f,n),x,0,k)); x+=f['hmtx'][n][0]*k
    return {'glyphs':res,'width':x}
def shaped(text,pat):
    f=slices(pat)[0]; b=io.BytesIO(); f.flavor=None; f.save(b); face=hb.Face(b.getvalue()); font=hb.Font(face); buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font,buf); order=f.getGlyphOrder(); k=1/f['head'].unitsPerEm; x=0; res=[]
    for i,p in zip(buf.glyph_infos,buf.glyph_positions): res.append(flat(pen(f,order[i.codepoint]),x+p.x_offset*k,p.y_offset*k,k)); x+=p.x_advance*k
    return {'glyphs':res,'width':x}
Z='fontsource-zcool-kuaile-*/package/files/*.woff2'; T='fontsource-kanit-*/package/files/kanit-thai-800-normal.woff2'
W=json.load(open('words.json'))
for k,v in {'waimai':'外卖','yiguo':'一锅端','r0':'煎','r1':'炒','r2':'煮','r3':'炸','r4':'蒸','r5':'焖','r6':'烤','r7':'炖','huo':'火'}.items(): W[k]=han(v,Z)
json.dump(W,open('../altar/words.json','w'))
