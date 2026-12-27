// 外卖守店 on paper: hands x staff grade x strength. five attributes like the 头家: node towersim3.cjs
const rnd=(s)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const HANDS={quick:.55,usual:.85,slow:1.35,mash:.25},CAP={D:20,C:35,B:50,A:70,S:100};
const secs=(a)=>4.4/(1+a*.015),twice=(s)=>s*.003,tired=(e,L)=>1+.045*(L-1)*(1-e/100),longer=(c)=>1+c*.002,dearer=(k)=>1+k*.003;   // 敏捷 力量 精力 魅力 手艺
// a stage: how many layers and dishes, orders in the first layer, more per layer, walk at the first layer and less per layer
const ST={3:{d:3,n:9,m:2,w:12,q:.4},5:{d:4,n:12,m:1.6,w:11.5,q:.5},7:{d:4,n:13,m:1.35,w:11,q:.45},10:{d:5,n:13,m:1.25,w:11,q:.33}};
function run(who,layers,at,seed){const R=rnd(seed),s=ST[layers],D=s.d;let rep=100,fed=0,fast=0,late=0,waste=0,pay=0,all=0,stock=Array(D).fill(3),cook=Array(D).fill(0),next=0;
 for(let L=1;L<=layers;L++){const cookT=secs(at)*tired(at,L),n=Math.round(s.n+s.m*(L-1)),walk=Math.max(6.5,s.w-s.q*(L-1)),due=[];let m=[],bad=0;for(let i=0;i<n;i++)due.push({at:i/n*17+R()*1.2});if(L===layers&&layers>=7)due.push({at:2,boss:1}),due.sort((a,b)=>a.at-b.at);all+=due.length;
  for(let t=0;t<45&&(due.length||m.length);t+=.05){while(due.length&&due[0].at<=t){const o=due.shift(),k=R(),gold=!o.boss&&L>2&&k<.09,hurry=!gold&&L>1&&k<.28;m.push({d:Math.floor(R()*D),t:0,need:o.boss?9:gold?3:1,v:o.boss?9:gold?3:1,w:walk*longer(at)*(o.boss?1.9:gold?1.25:hurry?.7:1)*(.93+R()*.14),hit:o.boss?25:gold?12:hurry?8:6});}
   for(const x of m){x.t+=.05;if(x.t>=x.w){late++;bad++;rep-=x.hit;}}m=m.filter(x=>x.t<x.w);
   for(let j=0;j<D;j++)if(stock[j]<3){cook[j]+=.05;if(cook[j]>=cookT){cook[j]=0;stock[j]=Math.min(3,stock[j]+(R()<twice(at)?2:1));}}
   next-=.05;if(next<=0&&(m.length||who==='mash')){next=HANDS[who]*(.8+R()*.4);let d=-1;if(who==='mash')d=Math.floor(R()*D);else{const w=m.filter(x=>stock[x.d]>0&&x.t>.4).sort((a,b)=>(a.w-a.t)-(b.w-b.t))[0];if(w)d=R()<.03?Math.floor(R()*D):w.d;}
    if(d>=0&&stock[d]>0){stock[d]--;const x=m.filter(y=>y.d===d).sort((a,b)=>(a.w-a.t)-(b.w-b.t))[0];if(x){x.need--;if(x.need<=.001){fed++;const q=x.t/x.w<.4;if(q)fast++;pay+=x.v*(q?1.15:1)*dearer(at);m.splice(m.indexOf(x),1);}else x.d=x.v===9?Math.floor(R()*D):x.d;}else{waste++;rep-=2;}}}
   if(rep<=0)return{layer:L-1,rep:0,fed,fast,late,waste,pay,all};}
  if(!bad)rep=Math.min(100,rep+5);}
 return{layer:layers,rep,fed,fast,late,waste,pay,all,won:1};}
const N=100,show=(who,layers,p)=>{const s={};let won=0;for(let i=0;i<N;i++){const r=run(who,layers,p,i*77+layers);won+=r.won?1:0;for(const k in r)s[k]=(s[k]||0)+r[k]/N;}return `${(won/N*100).toFixed(0).padStart(3)}% L${s.layer.toFixed(1)} rep${s.rep.toFixed(0).padStart(3)} fast${(s.fast/s.fed*100).toFixed(0).padStart(3)}% late${s.late.toFixed(1)} pay${s.pay.toFixed(0)}`;};
const want=+process.argv[2];for(const L of want?[want]:[3,5,7,10])console.log([`== ${L} layers`,...Object.entries(CAP).flatMap(([g,c])=>[[g+' new ',Math.round(c*.35)],[g+' full',c]]).map(([g,p])=>` ${g} ${String(p).padStart(3)} ${secs(p).toFixed(1)}s  `+['quick','usual','slow','mash'].map(w=>w[0]+' '+show(w,L,p)).join(' | '))].join('\n'));
