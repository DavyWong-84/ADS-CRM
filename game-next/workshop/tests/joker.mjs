// hirings until the first S made by merging, with j joker cards of grade A at hand (each stands for any one A)
const ODDS=[62,26,9,2.5,.5], F=12, N=1500;
const roll=()=>{let x=Math.random()*100;for(let g=0;g<5;g++){if((x-=ODDS[g])<0)return g;}return 0;};
const steps=[[10,0],[10,0],[6,2],[6,3]];
function run(j,max=6000){const c=Array.from({length:5},()=>Array(F).fill(0)),sum=(g)=>c[g].reduce((a,b)=>a+b,0);
 const eat=(g,n,keep)=>{while(n-->0){let best=-1;for(let f=0;f<F;f++)if(c[g][f]&&f!==keep&&(best<0||c[g][f]<c[g][best]))best=f;if(best<0)best=keep;c[g][best]--;}};
 for(let i=1;i<=max;i++){const g=roll();c[g][Math.floor(Math.random()*F)]++;
  for(let g=0;g<4;g++)for(;;){const [need,same]=steps[g],wild=g===3?j:0;if(sum(g)+wild<need)break;const f=c[g].indexOf(Math.max(...c[g]));if(c[g][f]+wild<same)break;if(g===3)return i;const s=same||1;let pick=f;if(!same){do{pick=Math.floor(Math.random()*F);}while(!c[g][pick]);}c[g][pick]-=s;eat(g,need-s,pick);c[g+1][pick]++;}}
 return max;}
for(const j of [0,1,2,3]){const a=Array.from({length:N},()=>run(j)).sort((x,y)=>x-y);console.log(j,'joker',a[N>>1]);}
