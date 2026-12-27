// why a quick player has to wait more than 5 s: why.cjs <game> levels
globalThis.location={search:'?debug=1&show=court,guide'};globalThis.localStorage={getItem:()=>null,setItem(){}};
const {pathToFileURL}=require('url'),R=process.argv[2]+'/src/game/',LEVELS=(process.argv[3]??'2,3,5,7').split(',').map(Number),DT=1/20;
(async()=>{const D=await import(pathToFileURL(R+'delivery.js')),data=await import(pathToFileURL(R+'data.js')),{cook,shelf}=D.DELIVERY;
const dishes=data.STAGES.hawker.recipes.map(id=>({id,price:data.RECIPES[id].price,time:cook.base+cook.step*data.RECIPES[id].steps.length}));
for(const level of LEVELS){const grade=Math.min(4,Math.floor((level-1)/2.5)),why={};for(let seed=1;seed<=24;seed++){const c=(k)=>D.RANKS.slice(0,level).filter(r=>r.gives===k).length,centre={level,offers:3+c('offers'),cooks:2+c('cooks'),riders:2+c('riders'),commission:c('commission')},who=(i)=>({id:i,grade,perk:null});
const sh=D.createShift({dishes,team:{cooks:Array.from({length:centre.cooks},(_,i)=>who(i)),riders:Array.from({length:centre.riders},(_,i)=>who(20+i))},centre,promo:D.promoFor(level,{}),seed:seed*77}),s=sh.state;let since=0,due=.7;
while(!s.over){sh.step(DT);const inn=s.orders.filter(o=>o.state!=='out'),room=inn.length<shelf,can=(s.offers.length&&room)||(s.riders.some(r=>!r.trip&&!r.away)&&inn.some(o=>o.state==='ready'));
if(!can){since+=DT;if(since>4){const k=(s.time>108?'end':'mid')+' '+(room?'room':'full')+' cook'+inn.filter(o=>o.state==='cook').length+' ready'+inn.filter(o=>o.state==='ready').length+' out'+s.riders.filter(r=>r.trip).length+' away'+s.riders.filter(r=>r.away).length;why[k]=(why[k]??0)+DT;}}else since=0;
if(can&&(due-=DT)<=0){due=.7;const i=s.riders.findIndex(r=>!r.trip&&!r.away);if(i>=0&&inn.some(o=>o.state==='ready'))sh.send(i);else{const o=[...s.offers].sort((a,b)=>b.pay/b.limit-a.pay/a.limit)[0];if(o&&room)sh.accept(o.id);}}}}
console.log(level,Object.entries(why).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>k+': '+(v/24).toFixed(1)+'s').join(' | '));}})();
