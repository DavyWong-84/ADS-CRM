// node glb.cjs <out.glb> <module path in the game> <js expression with m = the module>  [more triples]: a model of the game as a file for Blender
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const G=path.resolve(__dirname,'../next/game'),T=path.resolve(__dirname,'../threepkg/package');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'};
(async()=>{const a=process.argv.slice(2);
 const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/x.html'){r.writeHead(200,{'Content-Type':MIME['.html']});r.end('<script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><canvas id=c></canvas>');return;}
  const f=u.startsWith('/jsm/')?path.join(T,'examples',u):path.join(G,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('con',m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/x.html`);
 for(let i=0;i+2<a.length;i+=3){const b64=await p.evaluate(async([mod,expr])=>{
   const THREE=await import('three'),{GLTFExporter}=await import('/jsm/exporters/GLTFExporter.js'),kit=await import('/src/art/kit.js');if(kit.fontsReady)await kit.fontsReady().catch?.(()=>{});
   const m=await import('/'+mod);const root=await (new Function('m','THREE','kit','return ('+expr+')'))(m,THREE,kit);
   root.updateMatrixWorld(true);const drop=[],mats=new Map();
   root.traverse(o=>{if(o.isSprite||o.isPoints||(o.isMesh&&!o.visible)){drop.push(o);return;}if(!o.isMesh)return;const M=o.material,k=M.userData?.kitKind;
     if(!k&&M.blending===THREE.AdditiveBlending){drop.push(o);return;}
     let key=k||(M.map?'tex:'+M.map.uuid:'raw:'+M.uuid);let n=mats.get(key);if(!n){n=new THREE.MeshStandardMaterial({name:k?'kit_'+k:M.map?'tex'+(M.isMeshBasicMaterial?'glow':'')+mats.size:'raw'+mats.size,vertexColors:!!o.geometry.attributes.color,color:k?0xffffff:M.color,map:M.map||null,transparent:!!M.map,side:THREE.DoubleSide});if(M.opacity<1&&!M.map){n.opacity=M.opacity;n.transparent=true;}mats.set(key,n);}
     o.material=n;});
   for(const o of drop)o.parent?.remove(o);
   const buf=await new Promise((ok,no)=>new GLTFExporter().parse(root,ok,no,{binary:true,onlyVisible:true}));
   let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);},[a[i+1],a[i+2]]).catch(e=>{console.log(a[i],String(e).slice(0,400));return null;});
  if(b64){fs.writeFileSync(a[i],Buffer.from(b64,'base64'));console.log(a[i],(fs.statSync(a[i]).size/1024).toFixed(0)+' KB');}}
 await b.close();srv.close();})();
