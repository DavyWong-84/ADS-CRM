(async()=>{const s={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who:'mei',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};for(const k of ['skills','hawker1','kopitiam1','daichow1','hawker-1'])s.seen[k]=true;
 for(let i=1;i<=5;i++)s.stars['hawker-'+i]=3;
 const g=await require('./lib.cjs')(process.argv[2],{size:'390x844',lang:'zh',trial:false,save:s,out:'shots/street',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 for(const sel of ['.tkr-tools button:last-child','.tkr-gift.is-got']){await g.ev(()=>window.__tk.ui.show('map',{stageId:'hawker'}));await g.wait(700);const t0=Date.now();try{await g.p.click(sel,{timeout:20000});}catch(e){console.log(e.message.slice(0,1500));}console.log(sel,Date.now()-t0,'ms');await g.wait(600);console.log(await g.showing(),await g.ev(()=>document.querySelector('.tk-toasts,.tk-toast')?.innerText));}
 await g.end();})();
