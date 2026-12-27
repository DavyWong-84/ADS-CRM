// 外卖守店: the numbers in one place, a run with pretended hands, and the ordinary player's staff day by day
const crew=require('./crew20.cjs');
const rnd=(s)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// ten people cook for the delivery shop, two to a type
const TYPES={drink:['饮料点心','Raju','Ah Lian'],noodle:['粉面饭','Ah Fatt','Mei Ling'],fry:['小炒','Ah Beng','Ah Keong'],sea:['海鲜','Uncle Lim','Aunty Jane'],roast:['烧腊炖品','Ah Boy','Xiao Mei']};
// a dish: name, type, seconds for one portion, the venue that teaches it
const DISH=[['咖啡','drink',5,2],['拉茶','drink',6,2],['鸳鸯','drink',7,2],['生熟蛋','drink',7,2],['咖椰吐司','drink',8,2],['寿桃包','drink',15,4],['炒粿条','noodle',10,1],['福建面','noodle',12,1],['云吞面','noodle',11,2],['咖喱面','noodle',13,2],['蛋炒饭','noodle',10,3],
 ['炒萝卜糕','fry',10,1],['蚝煎','fry',12,1],['马来风光','fry',9,3],['咕噜肉','fry',14,3],['参巴虾','sea',15,3],['清蒸鱼','sea',22,3],['奶油虾','sea',17,4],['捞生','sea',15,4],['甘香蟹','sea',25,4],['肉骨茶','roast',22,3],['叉烧','roast',18,4],['烧鸭','roast',23,4],['烧味双拼','roast',26,4]].map(([name,type,secs,venue])=>({name,type,secs,venue}));
const GRADE='DCBAS',CAP=[20,35,50,70,100],BASE=[20,30,40,50,60],PER=4,GOOD=[.03,.05,.08,.12,.18];
const EXP={post:10,run:(n)=>45+5*LAYERS(n),to:(L)=>240*Math.pow(L/4.72,1.55)},levelOf=(x,g)=>Math.min(CAP[g],Math.max(1,Math.floor(4.72*Math.pow(x/240,1/1.55)))),average=(g,L)=>Math.min(CAP[g],(BASE[g]+PER*L)/5);
const eff=(sum)=>({fast:1+Math.sqrt(sum)/28,feed:10+sum*.1,tired:.05/(1+sum/300),slow:1+Math.sqrt(sum)/150,price:1+Math.sqrt(sum)/150});
const BLOCK=(n)=>Math.ceil(n/10),LAYERS=(n)=>Math.min(10,2+BLOCK(n)),DISHES=(n)=>n<=10?3:n<=40?4:5,PLACES=(n)=>Math.min(20,3+Math.floor((n-1)/5)),WALK=(n)=>14-(n-1)*.03,ORDERS=(n)=>10+(n-1)*.05;
const venueAt=(n)=>n<=10?1:n<=50?2:n<=75?3:4,HANDS={quick:.55,usual:.85,slow:1.25,mash:.25};
// the menu of a stage: one quick dish, one slow one, the others between; another set every stage
function menu(n){const R=rnd(n*31+5),v=venueAt(n),own=DISH.filter(x=>x.venue<=v).sort((a,b)=>a.secs-b.secs),d=DISHES(n),out=[];for(let i=0;i<d;i++){const a=Math.floor(i*own.length/d),b=Math.floor((i+1)*own.length/d);out.push(own[a+Math.floor(R()*(b-a))]);}return out;}
function run(who,n,sum,seed,need,hunger,{good=0,helpers=true}={}){const R=rnd(seed),e=eff(sum),list=menu(n),d=list.length,layers=LAYERS(n),b=BLOCK(n),boss=n%10===0,dt=.1,feed0=e.feed/(eff(need).feed*hunger);
 const weight=list.map(x=>Math.pow(1/x.secs,.7)),all=weight.reduce((x,y)=>x+y,0),pick=()=>{let r=R()*all,i=0;while(i<d-1&&r>weight[i])r-=weight[i++];return i;};
 let most=3,cookK=1,walkK=1,feed=feed0,rep=100,rush=0,next=0,late=0,fed=0,fast=0,taps=0,time=0;const stock=Array(d).fill(3),cook=Array(d).fill(0);
 for(let L=1;L<=layers;L++){const due=[];let left=ORDERS(n)*(.7+.3*(L-1)/(layers-1)),m=[],bad=0;
  while(left>.4){const k=R(),o=n>5&&k<.07?{need:3,hit:12,w:1.35,k:'gold'}:n>2&&k<.07+Math.min(.22,.1+b*.012)?{need:1,hit:8,w:.7}:n>20&&k<Math.min(.5,.33+b*.015)&&L>1?{need:2,hit:8,w:1.15}:{need:1,hit:6,w:1};left--;o.need*=.72+R()*.28;o.d=pick();due.push(o);}
  due.forEach((o,i)=>{o.at=i/due.length*17+R()*1.2;});if(boss&&L===layers)due.push({need:5+b*.7,hit:30,w:2.2,at:3,boss:1,d:pick()});due.sort((x,y)=>x.at-y.at);
  const speed=e.fast*(1+good)/cookK/(1+e.tired*(L-1)),walk=WALK(n)*e.slow/eff(need).slow*walkK;
  for(let t=0;t<48&&(due.length||m.length);t+=dt){time+=dt;while(due.length&&due[0].at<=t){const o=due.shift();m.push({...o,t:0,W:walk*o.w*(.93+R()*.14)});}
   for(const x of m){x.t+=dt;if(x.t>=x.W){late++;bad++;rep-=x.hit;x.out=1;}}if(m.some(x=>x.out))m=m.filter(x=>!x.out);if(rep<=0)return{ok:0,layer:L-1,rep:0,late,fed,time};
   for(let j=0;j<d;j++)if(stock[j]<most){cook[j]+=dt*speed;if(cook[j]>=list[j].secs){cook[j]=0;stock[j]++;}}
   next-=dt;if(next>0||!(m.length||who==='mash'))continue;next=HANDS[who]*(.8+R()*.4);
   if(rush>=6&&m.length>=3&&who!=='mash'){rush=0;m.sort((x,y)=>(x.W-x.t)-(y.W-y.t));for(const x of m.slice(0,5))x.need-=2*feed;fed+=m.filter(x=>x.need<=0).length;m=m.filter(x=>x.need>0);continue;}
   let k=-1;if(who==='mash')k=Math.floor(R()*d);else{let w=null;for(const x of m)if(x.t>.4&&stock[x.d]>0&&(!w||x.W-x.t<w.W-w.t))w=x;if(w)k=R()<.03?Math.floor(R()*d):w.d;}
   if(k<0||!stock[k])continue;stock[k]--;taps++;let x=null;for(const y of m)if(y.d===k&&(!x||y.W-y.t<x.W-x.t))x=y;if(!x){rep-=2;continue;}x.need-=feed;if(x.need<=.02){fed++;if(x.t/x.W<.42){fast++;rush++;}m.splice(m.indexOf(x),1);}else if(x.boss)x.d=pick();}
  if(!bad)rep=Math.min(100,rep+5);
  if(helpers&&L%2===0&&L<layers){const p=Math.floor(R()*5);if(p===0)cookK*=.9;else if(p===1)most++;else if(p===2)walkK*=1.08;else if(p===3)rep=Math.min(100,rep+15);else feed*=1.08;}}
 return{ok:1,layer:layers,rep,late,fed,time,taps,share:fast/fed};}
const rate=(who,n,sum,need,hunger,N=50,o)=>{const s={ok:0,rep:0,fast:0,time:0,fed:0};for(let i=0;i<N;i++){const r=run(who,n,sum,i*7919+n*13,need,hunger,o);s.ok+=r.ok;s.rep+=r.rep;s.time+=r.time;s.fed+=r.fed;s.fast+=r.share||0;}return{ok:s.ok/N,rep:s.rep/N,fast:s.fast/Math.max(1,s.ok),time:s.time/N,fed:s.fed/N};};
// ---- the ordinary player: three tickets a day (a few more from chests), all of them used; each shop trains one
const dayOf=(n)=>90*Math.pow(n/100,1.45),SHOPS=[13,38,68,98],stageOn=(d)=>Math.max(1,Math.min(100,Math.floor(100*Math.pow(Math.max(0,d)/90,1/1.45))));
function teamOn(d,n=stageOn(d)){let x=0,posts=[0,0,0,0];for(let k=0;k<d;k++){x+=3.3*EXP.run(stageOn(k));SHOPS.forEach((at,i)=>{if(k+10>=at)posts[i]+=EXP.post*16;});}posts.sort((a,b)=>b-a);const grades=crew[Math.min(150,Math.max(10,Math.round(10+d)))],p=PLACES(n);let sum=0,good=0,levels=[];
 for(let i=0;i<p;i++){const g=Math.max(0,Math.min(4,grades[i])),lo=Math.floor(g),f=g-lo,mine=x*(i<3?1:Math.max(.55,1-i*.022))+(posts[i]||0),L=(k)=>levelOf(mine,k),a=(1-f)*average(lo,L(lo))+f*average(Math.min(4,lo+1),L(Math.min(4,lo+1)));sum+=a;levels.push(L(Math.min(4,Math.round(g))));if(i<10)good+=GOOD[Math.round(g)]*.9/5;}
 return{sum:Math.round(sum),good,levels,grades:grades.slice(0,p).map(g=>GRADE[Math.max(0,Math.min(4,Math.round(g)))]).join('')};}
module.exports={rnd,TYPES,DISH,GRADE,CAP,BASE,PER,GOOD,EXP,levelOf,average,eff,BLOCK,LAYERS,DISHES,PLACES,WALK,ORDERS,venueAt,HANDS,menu,run,rate,dayOf,stageOn,teamOn};
if(require.main===module){for(const n of process.argv[2].split(',').map(Number)){const t=teamOn(dayOf(n),n),need=Math.round(t.sum*.95),goal=n%10===0?.6:.95-.025*((n-1)%10);let lo=.6,hi=3;for(let i=0;i<7;i++){const o=(lo+hi)/2;rate('usual',n,t.sum,need,o,40,{good:t.good}).ok>goal?lo=o:hi=o;}const o=(lo+hi)/2,f=(w,s)=>{const r=rate(w,n,s,need,o,40,{good:t.good});return `${(r.ok*100).toFixed(0)}%/${r.rep.toFixed(0)}/${(r.fast*100).toFixed(0)}`;};const e=eff(t.sum);
 console.log(`${String(n).padStart(3)} +${dayOf(n).toFixed(0).padStart(2)}d ${t.grades} Lv${t.levels[0]}-${t.levels.at(-1)} sum${t.sum} good${(t.good*100).toFixed(0)}% fast×${e.fast.toFixed(2)} hunger ${o.toFixed(2)} ${menu(n).map(x=>x.name+(x.secs/e.fast/(1+t.good)).toFixed(1)).join(' ')} ${rate('usual',n,t.sum,need,o,20,{good:t.good}).time.toFixed(0)}s | quick ${f('quick',t.sum)} usual ${f('usual',t.sum)} slow ${f('slow',t.sum)} mash ${f('mash',t.sum)} | team ×.8 ${f('usual',t.sum*.8)} ×1.25 ${f('usual',t.sum*1.25)} slow×1.25 ${f('slow',t.sum*1.25)}`);}}
