import * as data from './game/src/game/data.js';
for (const id of data.STAGE_ORDER) { const v = data.STAGES[id]; v.levels.forEach((l,i)=>{ const x=l.intro||{}; if(id==='hawker'||x.tip&&i<3) console.log(l.id,l.name,l.customers,'|',l.recipes.join(','),'|',x.dish||'',x.mod||'','|',(x.tip||''),'|',l.story||''); }); }
