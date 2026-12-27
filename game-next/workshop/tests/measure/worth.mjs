const g=process.argv[2]; const D=await import(g+'/src/game/guard-data.js'), G=await import(g+'/src/game/guard.js'), P=await import(g+'/src/game/powers.js'), B=await import(g+'/src/game/balance.js');
const team=(n,grade,full,up)=>{const list=Array.from({length:n},(_,i)=>({id:i+1,grade,face:[0,1,2,4,5,6,7,8,9,11][i%10],gx:full?1e7:0,up})), save={staff:{list,posts:{}},guard:{posts:{}}};
 G.trainTeam(save,list.map(o=>o.id)); const sums={strength:0,agility:0,craft:0,energy:0,charm:0};
 for(const o of list){const a=G.attrsOf(o),s=Object.values(a).reduce((x,y)=>x+y,0),l=G.powerOf(o)/10/s; for(const k in sums) sums[k]+=a[k]*l;} const p=D.teamPowers(sums); return {pow:Math.round(Object.values(sums).reduce((a,b)=>a+b)),lv:G.levelOf(list[0]).level??G.levelOf(list[0]),x:p.hit*p.fast*(1+p.craft),hit:p.hit,fast:p.fast,craft:p.craft};};
const one=team(2,0,false,0).x;
for(const [n,gr,full,up] of [[2,0,false,0],[10,2,false,0],[10,2,true,0],[20,2,false,0],[20,2,true,0],[20,3,false,0],[20,3,true,0],[20,4,false,0],[20,4,true,0],[20,4,true,5],[20,4,true,10]]){const t=team(n,gr,full,up);console.log(n,'DCBAS'[gr],full?'full':'new','*'+up,'lv',t.lv,'power',t.pow,'x',(t.x/one).toFixed(2));}
console.log('hero',[1,30,50,70,100].map(l=>D.leadOf(l).toFixed(2)).join(' '),'food',D.GRADED.hit);
console.log('PER10',B.PER10,'GEAR_MAX',B.GEAR_MAX,'skill shards',P.SHARDS_FOR_LEVEL.length,P.SHARDS_FOR_LEVEL.reduce((a,b)=>a+b),'gear pieces',P.GEAR_PIECES.reduce((a,b)=>a+b),'grades',P.GRADES, 'wok30',B.GEAR_GIVES.wok(30),'out30',B.GEAR_GIVES.outfit(30));
