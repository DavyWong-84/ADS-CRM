import re,shutil,os
R='/tmp/claude-0/s/131350770848/scratchpad/next/redesign/'
A,B,C=R+'a/',R+'b/',R+'c/'
rd=lambda f:open(f,encoding='utf-8').read()
def wr(f,s): open(C+f,'w',encoding='utf-8').write(s)
css=rd(A+'a.css')
root={'--bg':'#F5F0E6','--bg2':'#E9DFCD','--line':'#E7DDCA','--lip':'#DCCDB4','--ink':'#3B3029','--sub':'#75685B','--faint':'#B5A893','--red':'#E85630','--red-t':'#F47B4A','--red-d':'#B93D1A','--gold':'#FFD877','--gold-t':'#FFE8A8','--gold-d':'#E2B84E','--gold-ink':'#6B4700','--jade':'#1F8A58','--jade-d':'#17704A','--jade-s':'#E3F3EA'}
for k,v in root.items(): css=re.sub(re.escape(k)+r':#[0-9A-Fa-f]{6}',k+':'+v,css,count=1)
css=css.replace('#E5EFEA','#F5F0E6').replace('#E4EAE7','#EDE6DA').replace('#9AA8A2','#A6998A').replace('#D2DBD6','#DDD3C2')
css+='\n.nav{border:0;border-radius:18px 18px 0 0;box-shadow:0 -2px 12px rgba(90,60,30,.13)}.nav .on{color:var(--red)}.nav .on::before{background:#FDE8DE}\n'
wr('a.css',css)
ui=rd(B+'ui.css').replace('--sub:#85776A','--sub:#75685B'); wr('ui.css',ui)
if not os.path.isdir(C+'img'): shutil.copytree(B+'img',C+'img')
warm=lambda s:s.replace('#E9F2ED','#F5F0E6').replace('#F7FBF8','#FFFBF3').replace('#C4D6CC','#E0D3BC').replace('#B9CCC2','#D3C4AA')
# from a
for n in ['home','shop','road','level-start','cooking','bill','kitchen','ingredients','draw','delivery']:
    s=warm(rd(A+n+'.html'))
    if n=='home':
        s=s.replace('linear-gradient(#BFE0DA,#E3F0E8 62%,#F5F0E6)','linear-gradient(#CDE7EE,#EAF1E6 60%,#F5F0E6)')
        l=re.search(r'<div class="col l">.*?</div>\s*<div class="col r">.*?</div>',s,re.S); g='../../game/assets/ui/'
        ic=lambda p,t,d='':f'<a class="si {d}"><img src="{g}{p}.webp" alt=""><span>{t}</span></a>'
        s=s.replace(l.group(0),'<div class="col l">'+ic('gift','领奖','d')+ic('mail','邮箱')+'</div>\n<div class="col r">'+ic('pass','会员卡')+ic('e_delivery','背包')+'</div>')
    wr(n+'.html',s)
# from b
def nav(s,on):
    s=s.replace('闯关</div>','开店</div>').replace('后厨</div>','厨房</div>').replace('ui/map.webp','ui/shop.webp'); return s
for n in ['staff','staff-choose','staff-one','staff-raise','staff-full','hero','daily','court']:
    s=nav(rd(B+n+'.html'),n)
    wr(n+'.html',s)
wr('ui.css',rd(C+'ui.css')+'\n.seat:has(.lock){visibility:hidden}\n')
s=rd(C+'hero.html')
i=s.index('<div class="abs row sp" style="left:14px;right:14px;top:598px">'); j=s.index('<div class="abs c" style="left:0;right:0;top:716px">')
sk=[('freeze','冻结','3 级',1),('boost','猛火','2 级',1),('tea','凉茶','1 级',0),('double','双倍','1 级',0),('helper','帮手','1 级',0)]
cell=lambda f,n,l,u:f'<div class="card" style="flex:1;height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative"><img src="img/skill-{f}.svg" width="36" height="36" alt=""><b style="font-size:12px;line-height:15px">{n}</b><span class="s" style="line-height:13px">{l}</span>'+('<span style="position:absolute;right:-3px;top:-5px;width:18px;height:18px;border-radius:50%;background:var(--good);border:2px solid #fff;color:#fff;font:700 11px/14px sans-serif;text-align:center">↑</span>' if u else '')+'</div>'
s=s[:i]+'<div class="abs row sp" style="left:14px;right:14px;top:598px"><h2>技能</h2></div>\n<div class="abs row" style="left:12px;right:12px;top:622px;gap:7px">'+''.join(cell(*x) for x in sk)+'</div>\n'+s[j:].replace('top:716px','top:724px',1)
wr('hero.html',s)
wr('a.css',rd(C+'a.css').replace('rgba(20,38,33,.55)','rgba(52,38,28,.52)'))
for n in ['shop','court']:
    s=rd(C+n+'.html'); i=s.index('<body>')+6; m=re.search(r'<div class="dim[^>]*>',s)
    s=s[:i]+'<img src="home.png" style="position:absolute;left:0;top:0;width:412px;height:860px" alt="">'+s[m.start():]; wr(n+'.html',s)
