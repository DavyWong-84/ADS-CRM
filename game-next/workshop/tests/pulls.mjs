// how many hirings until the first A and the first S, with the old rule and with "same person" rules
const ODDS=[62,26,9,2.5,.5], F=12, N=1500;
const roll=()=>{let x=Math.random()*100;for(let g=0;g<5;g++){if((x-=ODDS[g])<0)return g;}return 0;};
function run(rule,max=6000){const c=Array.from({length:5},()=>Array(F).fill(0)),sum=(g)=>c[g].reduce((a,b)=>a+b,0);let A=0,S=0,m=0;
 const eat=(g,n,keep)=>{while(n--){let best=-1;for(let f=0;f<F;f++)if(c[g][f]&&f!==keep&&(best<0||c[g][f]<c[g][best]))best=f;if(best<0)best=keep;c[g][best]--;}};
 for(let i=1;i<=max;i++){const g=roll();c[g][Math.floor(Math.random()*F)]++;if(g===4&&rule.luck!==false)S||=i;
  for(let g=0;g<4;g++)for(;;){const {need,same}=rule.steps[g];if(sum(g)<need)break;const f=c[g].indexOf(Math.max(...c[g]));if(c[g][f]<same)break;const s=same||1;let pick=f;if(!same){do{pick=Math.floor(Math.random()*F);}while(!c[g][pick]);}c[g][pick]-=s;eat(g,need-s,pick);c[g+1][pick]++;if(g===3){m++;S||=i;}}
  if(!A&&sum(3)+sum(4))A=i;if(m){return {A,S,M:i};}}
 return {A,S,M:max};}
const med=(a)=>a.sort((x,y)=>x-y)[a.length>>1];
for(const [name,steps] of Object.entries({old:[[10,0],[10,0],[5,0],[5,0]],'A2+3 S3+3':[[10,0],[10,0],[5,2],[6,3]],'A2+4 S3+3':[[10,0],[10,0],[6,2],[6,3]],'A2+3 S3+2':[[10,0],[10,0],[5,2],[5,3]]})){
 const r=Array.from({length:N},()=>run({steps:steps.map(([need,same])=>({need,same}))}));console.log(name,'first A',med(r.map(x=>x.A)),'| first S made by merging',med(r.map(x=>x.M)),'| first S any way',med(r.map(x=>x.S)));}
