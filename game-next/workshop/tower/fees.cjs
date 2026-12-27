// all fees from the first day, each comes down by reaching a goal of its own. node fees.cjs
const m=require('./rules.cjs');
// goals: kept: stages 20 40 60 80 100 | deal: orders brought 1000 5000 15000 | ads: 神速 500 3000 10000 | rank: stages with three stars 10 25 45
//        ride: stages won without one late 5 20 40 | box: bosses fed 8 20 40 (one on a small stage, three on a big one) | the tax follows the 抽成. Weather and new orders still come step by step.
// the start: what an ordinary shop pays today, every item on; `steps`: what is left after each goal
const FEES={deal:{name:'优惠',steps:[.15,.12,.09,.06]},kept:{name:'平台抽成',steps:[.30,.29,.28,.27,.26,.25]},ads:{name:'广告',steps:[.05,.035,.02,.01]},rank:{name:'排名',steps:[.03,.02,.01,0]},ride:{name:'骑手补贴',steps:[1.5,1,.5,0]},box:{name:'包装盒',steps:[.5,.4,.3,.2]}},TAX=.08;
const bill=(counter,at,boxes=1)=>{const v=(k)=>FEES[k].steps[Math.min(at[k]??0,FEES[k].steps.length-1)],food=counter*1.3,deal=food*v('deal'),sold=food-deal,kept=sold*v('kept'),tax=kept*TAX,ads=food*v('ads'),rank=food*v('rank'),ride=v('ride'),box=v('box')*boxes;return{food,deal,kept,tax,ads,rank,ride,box,net:sold-kept-tax-ads-rank-ride-box};};
module.exports={FEES,TAX,bill};
if(require.main===module){const f=(x)=>x.toFixed(2),none={},all=Object.fromEntries(Object.keys(FEES).map(k=>[k,9]));
 for(const c of [10,20,40]){const a=bill(c,none),b=bill(c,all);console.log('counter',c,'app',f(a.food),'| start:',Object.entries(a).slice(1).map(([k,v])=>k+' '+f(v)).join(' '),'=',(a.net/a.food*100).toFixed(0)+'% of app,',(a.net/c*100).toFixed(0)+'% of counter | end:',Object.entries(b).slice(1).map(([k,v])=>k+' '+f(v)).join(' '),'=',(b.net/b.food*100).toFixed(0)+'%,',(b.net/c*100).toFixed(0)+'%');for(const k of Object.keys(FEES))console.log('   only',k,'+'+f(bill(c,{[k]:9}).net-a.net));}
 let orders=0,fast=0,clean=0,runs=0;const marks=[10,20,30,40,50,60,70,80,90,100];let at=0;for(let d=0;d<=90;d++){const n=m.stageOn(d),per=m.LAYERS(n)*m.ORDERS(n)*.85;runs+=3.3;orders+=3.3*per;fast+=3.3*per*.55;while(at<marks.length&&m.dayOf(marks[at])<=d){console.log('stage',marks[at],'day',10+d,'runs',runs.toFixed(0),'orders',orders.toFixed(0),'神速',fast.toFixed(0));at++;}}}
