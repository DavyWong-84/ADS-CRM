// what each 守店技能 (of an S) and each card is worth by itself, on a team a little too strong, so that it can be seen: node skillworth.cjs <stage> <crowd> <strength> <skills|cards>
const m=require('./rules.cjs'),b=require('./boosts.cjs'),[n,c,k]=process.argv.slice(2,5).map(Number),what=process.argv[5],t=m.teamOn(m.dayOf(n),n),need=Math.round(t.sum*.95),H=Math.min(1.9,1.1+n*.02),N=220,len=m.PLACES(n),all=[...b.STAFF],ids=all.map(s=>s.id);
const go=(o)=>{const r=m.rate('usual',n,t.sum*k,need,H,N,{good:t.good,crowd:c,grades:'S'.repeat(len),ban:ids,...o});return `${Math.round(r.ok*100)}/${Math.round(r.rep)}`;},out=[`stage ${n} win/信誉: no skills ${go({skills:false})}`];
if(what==='skills'){for(const s of all){b.STAFF.splice(0,99,s);out.push(`${s.who} ${go({})}`);}b.STAFF.splice(0,99,...all);out.push(`all ${go({})}`,`all with their cards ${go({ban:[]})}`);}
else for(const x of b.ALL){const old=x.good;out.push(`without ${x.name} ${go({skills:false,ban:[...ids,x.id]})}`);}
console.log(out.join(' | '));
