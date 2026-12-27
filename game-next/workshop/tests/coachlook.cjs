// the lesson of the freeze skill over a level with the blue plates, and the pause window over it
const [root,size,lang]=process.argv.slice(2);(async()=>{const s={v:1,coins:900,gems:5,stars:{},seen:{home:true,news:true},hero:{who:'lin',xp:300,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(const v of ['hawker','kopitiam'])for(let i=1;i<=30;i++)s.stars[v+'-'+i]=2;for(let i=1;i<18;i++)s.stars['daichow-'+i]=2;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save:s,out:'shots/coach',query:'debug=1&seed=5'});
 await g.ev(()=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;window.__tk.startLevel('daichow-18');});
 await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:40000});await g.wait(3500);await g.shot('a-'+size+lang);
 const m=await g.ev(()=>{const b=document.querySelector('.tk-coach__bubble')?.getBoundingClientRect();const over=[...document.querySelectorAll('.tk-traytag')].filter(e=>{const r=e.getBoundingClientRect();const x=(Math.max(r.left,b.left)+Math.min(r.right,b.right))/2,y=(Math.max(r.top,b.top)+Math.min(r.bottom,b.bottom))/2;return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;});return [b?.width|0,over.length];});console.log('bubble, plates under it',JSON.stringify(m));
 await g.end();})();
