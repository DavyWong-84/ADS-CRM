// how much there is to do in a delivery run, and what quick hands are worth: idle2.cjs <game> [levels]
globalThis.location={search:'?debug=1&show=court,guide'};globalThis.localStorage={getItem:()=>null,setItem(){}};
const {pathToFileURL}=require('url'),R=process.argv[2]+'/src/game/',LEVELS=(process.argv[3]??'1,2,3,4,5,6,7,8,9,10').split(',').map(Number),N=16,DT=1/20;
(async()=>{const D=await import(pathToFileURL(R+'delivery.js')),data=await import(pathToFileURL(R+'data.js')),{cook,shelf}=D.DELIVERY;
const dishes=data.STAGES.hawker.recipes.map(id=>({id,price:data.RECIPES[id].price,time:cook.base+cook.step*data.RECIPES[id].steps.length}));
for(const level of LEVELS){const grade=Math.min(4,Math.floor((level-1)/2.5)),out={};
 for(const [mode,react] of [['quick',.7],['usual',1.6],['slow',3.2]]){const all={rm:0,on:0,late:0,lost:0,quick:0,golds:0,taps:0,idle:0,run:0,missed:0},gaps=[];
  for(let seed=1;seed<=N;seed++){const c=(k)=>D.RANKS.slice(0,level).filter(r=>r.gives===k).length,centre={level,offers:D.DELIVERY.offers+c('offers'),cooks:2+c('cooks'),riders:2+c('riders'),commission:c('commission')},who=(i)=>({id:i,grade,perk:null});
   const sh=D.createShift({dishes,team:{cooks:Array.from({length:centre.cooks},(_,i)=>who(i)),riders:Array.from({length:centre.riders},(_,i)=>who(20+i))},centre,promo:D.promoFor(level,{}),seed:seed*77}),s=sh.state;let since=0,due=react;
   while(!s.over){for(const e of sh.step(DT))if(e.type==='missed')all.missed++;const room=s.orders.filter(o=>o.state!=='out').length<shelf,can=(s.riders.some(r=>r.away)&&s.orders.filter(o=>o.state==='ready').length>2)||(s.offers.length&&room)||(s.riders.some(r=>!r.trip&&!r.away)&&s.orders.some(o=>o.state==='ready'));all.run+=DT;
    if(!can){all.idle+=DT;since+=DT;}else if(since){gaps.push([since,s.time-since]);since=0;}
    if(can&&(due-=DT)<=0){due=react;all.taps++;const w=s.riders.findIndex(r=>r.away);if(w>=0&&mode!=='slow'&&s.orders.filter(o=>o.state==='ready').length>2)sh.call(w);const i=s.riders.findIndex(r=>!r.trip&&!r.away);if(i>=0&&s.orders.some(o=>o.state==='ready'))sh.send(i);else{const o=[...s.offers].sort((a,b)=>b.pay/b.limit-a.pay/a.limit||a.wait-b.wait)[0];if(o&&room)sh.accept(o.id);}}}
   const r=sh.result();all.rm+=r.net;for(const k of ['on','late','lost','quick','golds'])all[k]+=r[k==='on'?'onTime':k]??0;}
  gaps.sort((a,b)=>b[0]-a[0]);const f=(x,d=1)=>(x/N).toFixed(d);
  out[mode]=`RM${f(all.rm,0)} on ${f(all.on)} late ${f(all.late)} lost ${f(all.lost)} missed ${f(all.missed)} 神速 ${f(all.quick)} 金 ${f(all.golds)} | ${f(all.run,0)}s taps ${f(all.taps,0)} every ${(all.run/all.taps).toFixed(1)}s idle ${Math.round(100*all.idle/all.run)}% gaps ${gaps.slice(0,3).map(g=>g[0].toFixed(0)+'@'+g[1].toFixed(0)).join(' ')} over5s ${f(gaps.filter(g=>g[0]>5).length)}`;}
 console.log(`${level}\n  quick ${out.quick}\n  usual ${out.usual}\n  slow  ${out.slow}`);}})().catch(e=>console.log(e.stack));
