// pictures of the pages around a level: node pages.cjs <root> <size> <lang> <tag> [who]
const lib=require('./lib.cjs'),[,,root,size='390x844',lang='zh',tag='',who='chen']=process.argv;
(async()=>{
 const all=(v,n,s=3)=>Object.fromEntries(Array.from({length:n},(_,i)=>[`${v}-${i+1}`,s]));
 const g=await lib(root,{lang,size,out:'shots/pages',trial:false,query:'debug=1&seed=7&show=bright,guide',save:{v:1,coins:640,stars:{...all('hawker',4)},hero:{who,xp:90,spent:{},talent:1},upgrades:{hawker:{}},seen:{trial:true}}});
 const n=(x)=>`${tag}${x}-${size}-${lang}`;
 const intro=async(id,stars={},coins=640)=>{const o=await g.ev(([id,stars,coins])=>{const T=window.__tk,s=T.G.save;const d=T.data,lv=d.STAGES[id.split('-')[0]].levels[id.split('-')[1]-1];if(s){s.stars=stars;s.coins=coins;}T.ui.show('intro',{level:lv});return !!s;},[id,stars,coins]);await g.wait(900);await g.shot(n('intro-'+id));const over=await g.over();if(over.length)console.log(id,'over:',over.join(' | '));if(!o)console.log('no save handle');};
 await intro('hawker-1');await intro('hawker-3',all('hawker',2));await intro('hawker-4',all('hawker',3));await intro('hawker-5',all('hawker',4));
 if(await g.p.$('.tkb-offer .tkb-yellow')){await g.tap('.tkb-offer .tkb-yellow',800);await g.shot(n('intro-hawker-5-bought'));}
 {const k=await g.p.$('.tkb-kit__one');if(k){await k.click();await g.wait(500);await g.shot(n('intro-kit'));await g.ev(()=>document.querySelector('.tk-notewin__close')?.click());}}
 await intro('hawker-10',all('hawker',9));await intro('hawker-20',all('hawker',19));await intro('hawker-12',all('hawker',12),900);await intro('kopitiam-2',all('hawker',30));await intro('daichow-6',{...all('hawker',30),...all('kopitiam',30)});await intro('restaurant-8',{...all('hawker',30),...all('kopitiam',30),...all('daichow',30)});
 const bill=async(name,id,r,gained,gifts=null)=>{await g.ev(([id,r,gained,gifts])=>{const T=window.__tk,d=T.data,[v,i]=id.split('-'),lv=d.STAGES[v].levels[i-1];T.ui.show('result',{level:lv,result:{money:Math.round(lv.stars[Math.min(2,r.at??2)]*(r.k??1)),stars:r.stars,served:r.served,lost:r.lost,perfects:r.perfects,burnt:r.burnt,bestCombo:4,dishes:{[lv.recipes[r.dish??0]]:9},time:90},reward:{coins:r.coins,newBest:!!r.best,hadBest:true},gifts,gained});},[id,r,gained,gifts]);await g.wait(3600);await g.shot(n('bill-'+name));const over=await g.over();if(over.length)console.log(name,'over:',over.join(' | '));};
 const got={xp:24,points:0,tasks:[],opened:[],presents:[],chest:null};
 await bill('2','hawker-5',{stars:2,k:.93,served:13,lost:1,perfects:7,burnt:2,coins:48},got);
 await bill('3','hawker-8',{stars:3,k:1.1,served:16,lost:0,perfects:12,burnt:0,coins:86,best:1,dish:1},{...got,tasks:[1,2]},[{kind:'money',amount:3},{kind:'shards',skill:'freeze',count:1}]);
 await bill('0','hawker-5',{stars:0,at:0,k:.7,served:4,lost:9,perfects:0,burnt:4,coins:12},got);
 await g.end();
})().catch(e=>{console.error(e);process.exit(1);});
