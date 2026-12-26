# one-time: no more than 2 / 3 / 4 / 4 dishes a level
import re
G='src/game/'
FIRST={
'data.js':{'hawker-6':'ckt ohchien','hawker-7':'ckt ohchien','hawker-8':'hokkien carrotcake','hawker-9':'ckt carrotcake','hawker-10':'ckt ohchien'},
'data-kopitiam.js':{'kopitiam-5':'toast eggs teh','kopitiam-6':'toast kopi wantan','kopitiam-7':'toast teh wantan','kopitiam-8':'toast kopi currymee','kopitiam-9':'toast wantan cham','kopitiam-10':'toast teh currymee'},
'data-daichow.js':{'daichow-6':'friedrice kangkung bkt steamfish','daichow-7':'friedrice bkt gulurou sambalprawn','daichow-8':'friedrice gulurou steamfish sambalprawn','daichow-9':'friedrice kangkung gulurou sambalprawn','daichow-10':'friedrice bkt steamfish sambalprawn'},
'data-restaurant.js':{'restaurant-5':'butterprawn yeesang roastduck bbqpork','restaurant-6':'butterprawn kamheongcrab yeesang peachbuns','restaurant-7':'kamheongcrab yeesang bbqpork peachbuns','restaurant-8':'butterprawn yeesang roastcombo peachbuns','restaurant-9':'butterprawn kamheongcrab roastduck peachbuns','restaurant-10':'kamheongcrab yeesang roastcombo peachbuns'},
}
LATER={
'data.js':['ckt hokkien','ckt carrotcake','hokkien ohchien','ckt ohchien','hokkien carrotcake','ckt ohchien','ohchien hokkien','ckt carrotcake','ohchien carrotcake','ckt hokkien',
 'hokkien carrotcake','ckt hokkien','ckt carrotcake','hokkien ohchien','ohchien carrotcake','ckt ohchien','ckt hokkien','hokkien carrotcake','ckt ohchien','ckt hokkien'],
'data-kopitiam.js':['toast kopi eggs','toast eggs teh','toast kopi teh','toast kopi currymee','toast eggs cham','toast kopi wantan','toast kopi cham','wantan currymee kopi','eggs kopi wantan','toast cham currymee',
 'currymee teh eggs','toast kopi wantan','currymee toast kopi','toast wantan teh','currymee eggs cham','toast kopi eggs','wantan currymee teh','teh cham eggs','toast teh wantan','toast kopi currymee'],
'data-daichow.js':{4:'friedrice kangkung bkt steamfish',7:'friedrice kangkung bkt gulurou',8:'friedrice gulurou steamfish sambalprawn',9:'friedrice kangkung bkt sambalprawn',10:'kangkung bkt gulurou steamfish',14:'friedrice kangkung gulurou steamfish',15:'bkt gulurou steamfish sambalprawn',17:'friedrice kangkung bkt sambalprawn',18:'friedrice kangkung steamfish sambalprawn',19:'friedrice bkt gulurou sambalprawn'},
'data-restaurant.js':{5:'butterprawn yeesang roastduck kamheongcrab',7:'butterprawn roastduck bbqpork peachbuns',8:'yeesang kamheongcrab roastcombo peachbuns',9:'butterprawn yeesang kamheongcrab roastcombo',10:'butterprawn yeesang roastduck peachbuns',14:'butterprawn yeesang bbqpork peachbuns',15:'butterprawn yeesang kamheongcrab roastcombo',16:'yeesang roastduck kamheongcrab peachbuns',17:'butterprawn yeesang bbqpork peachbuns',18:'butterprawn yeesang kamheongcrab roastcombo',19:'butterprawn yeesang kamheongcrab roastcombo'},
}
q=lambda text:'['+', '.join(f"'{d}'" for d in text.split())+']'
for f in FIRST:
    s=open(G+f).read()
    for id,dishes in FIRST[f].items():
        m=re.search(rf"(\{{ id: '{id}',[^\n]*?recipes: )(\[[^\]]*\])(, mods: )(\[[^\]]*\]|[A-Z_]+)",s); assert m,id
        mods=m.group(4); have=dishes.split()
        if mods.startswith('['):
            keep=[x for x in re.findall(r"'([^']+)'",mods) if x.split('.')[0] in have]
        else:
            block=re.search(rf"const {mods} = \[([^\]]*)\]",s).group(1); keep=[x for x in re.findall(r"'([^']+)'",block) if x.split('.')[0] in have]
        if id=='hawker-8': keep=['hokkien.spicy','carrotcake.black']
        s=s[:m.start()]+m.group(1)+q(dishes)+m.group(3)+'['+', '.join(f"'{k}'" for k in keep)+']'+s[m.end():]
    i=s.index('const LATER = ['); j=s.index('\n];',i); rows=s[i:j].split('\n')
    want=LATER[f]; want=dict(enumerate(want)) if isinstance(want,list) else want
    for n,dishes in want.items():
        row=rows[n+1]; new=re.sub(r"^(  \['[^']*', '\w+', )(null|\[[^\]]*\])(, \[)",lambda m:m.group(1)+q(dishes)+m.group(3),row); assert new!=row or q(dishes) in row,(f,n,row); rows[n+1]=new
    s=s[:i]+'\n'.join(rows)+s[j:]
    open(G+f,'w').write(s)
