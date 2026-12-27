// the pages that need a level: pause, arrange, journey, tryout
(async()=>{const [root,size='390x844',lang='zh',tag='']=process.argv.slice(2);
 const save={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};
 for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)save.stars[`${s}-${i}`]=(i%4?3:2);for(let i=1;i<=12;i++)save.stars['daichow-'+i]=2;for(const k of ['hawker','kopitiam','daichow','skills','hawker1','kopitiam1','daichow1','hawker-1'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out:'shots/sheets',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 await g.ev(()=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;});
 for(const n of ['journey','map']){try{await g.ev((n)=>window.__tk.ui.show(n),n);await g.wait(900);await g.shot(tag+n);console.log(n,await g.showing());}catch(e){console.log(n,e.message.split('\n')[0]);}}
 await g.ev(()=>{window.__tk.startLevel('hawker-14');});await g.wait(2500);await g.ev(()=>window.__tk.ui.show('pause'));await g.wait(600);await g.shot(tag+'pause');
 await g.ev(()=>{const b=[...document.querySelectorAll('.tk-panel .tk-btn')].find(b=>/摆|จัด/.test(b.textContent));b?.click();});await g.wait(900);await g.shot(tag+'arrange');console.log(await g.showing());
 await g.end();})();
