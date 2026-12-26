// the home page at three moments: node homes.cjs <root> <size> <lang> <tag> [show]
const lib=require('./lib.cjs'),[,,root,size='390x844',lang='zh',tag='',show='bright,guide']=process.argv;
(async()=>{const all=(v,n,s=3)=>Object.fromEntries(Array.from({length:n},(_,i)=>[`${v}-${i+1}`,s]));
 const S={new:{stars:all('hawker',4)},mid:{stars:{...all('hawker',30),...all('kopitiam',11)}},late:{stars:{...all('hawker',30),...all('kopitiam',30),...all('daichow',30),...all('restaurant',7)}}};
 for(const k in S){const g=await lib(root,{lang,size,trial:false,out:'shots/home',query:'debug=1&seed=7&show='+show,save:{v:1,coins:3860,gems:120,upgrades:{hawker:{}},seen:{trial:true,home:true,'tut:hawker1':true,'opened:hawker':true,'opened:kopitiam':true,'opened:daichow':true,'opened:restaurant':true},hero:{who:'chen',xp:900,spent:{},talent:1},...S[k]}});
  await g.ev(()=>window.__tk.ui.show('home'));await g.wait(1500);await g.shot(`${tag}${k}-${size}-${lang}`);const o=await g.over();if(o.length)console.log(k,'over:',o.join(' | '));await g.end();}
})().catch(e=>{console.error(e);process.exit(1);});
