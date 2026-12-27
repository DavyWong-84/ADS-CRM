const m=await import('./game/src/game/data.js'); const data=m.default??m; const c=await import('./game/src/game/collection.js');
const f=Object.keys(c).filter(k=>/new/i.test(k)); console.log(f);
for(const l of data.STAGES.hawker.levels.slice(0,30)){console.log(l.id,JSON.stringify(c.newIn?c.newIn(l.id,data):c[f[0]](l.id,data)),JSON.stringify(l.intro||l.tutorial||''),l.patience,l.types.join(),l.stars.join('/'));}
