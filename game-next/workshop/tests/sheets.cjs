// every sheet of the game once: node sheets.cjs <root> <size> <lang> <tag> [names,comma]
(async()=>{const [root,size='390x844',lang='zh',tag='',only='']=process.argv.slice(2);
 const save={v:1,coins:42800,gems:235,stars:{},seen:{home:true},hero:{who:'chen',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};
 for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)save.stars[`${s}-${i}`]=(i%4?3:2);for(let i=1;i<=12;i++)save.stars['daichow-'+i]=2;for(const k of ['hawker','kopitiam','daichow','skills','hawker1','kopitiam1','daichow1','hawker-1'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out:'shots/sheets',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 await g.ev(()=>{const {G,data,ui}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;G.save.seen.news=true;ui.show('home');});await g.wait(400);
 const all=['shop','recipes','help','settings','draw','album','friends','news','venue','hero','daily','stamina','gems','giftcode','pack','mail','pass','staff'];
 for(const n of only?only.split(','):all){try{await g.show(n,n==='shop'||n==='venue'||n==='recipes'?{stageId:'hawker'}:undefined,800);await g.shot(`${tag}${n}`);const o=(await g.over()).filter(s=>!/tkh-/.test(s));console.log(n,await g.showing(),o.length?o.join(' | '):'');}catch(e){console.log(n,'ERR',e.message.split('\n')[0]);}await g.ev(()=>{for(let i=0;i<4;i++)window.__tk.ui.show('home');});await g.wait(250);}
 await g.end();})();
