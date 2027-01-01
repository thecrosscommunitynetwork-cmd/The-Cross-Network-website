const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const D=process.argv[2];const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(8767);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1420,height:1094}});
p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});
await p.goto('http://localhost:8767/rig.html');await p.waitForFunction(()=>window.ready,{timeout:120000});
const poses=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));const out=process.argv[4];fs.mkdirSync(out,{recursive:true});const t0=Date.now();
for(let i=0;i<poses.length;i++){await p.evaluate(q=>window.renderPose(q),poses[i]);await p.screenshot({path:`${out}/${String(i).padStart(5,'0')}.png`,omitBackground:true});
 if(i%100==0&&i)console.log('sprite',i,'/',poses.length,Math.round((Date.now()-t0)/1000)+'s');}
await b.close();srv.close();console.log('sprites done',poses.length)})();
