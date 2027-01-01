// node render.cjs <episodeDir> [frame,frame,...]  -> renders all frames (or just the listed ones) as JPGs
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const D=__dirname, EP=process.argv[2], only=process.argv[3]?process.argv[3].split(',').map(Number):null;
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.resolve(D,'.'+path.posix.normalize('/'+decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(path.resolve(D)+path.sep)){r.writeHead(403);r.end();return}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(8767,'127.0.0.1');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
await p.goto('http://localhost:8767/world.html');await p.waitForFunction(()=>window.ready,{timeout:60000});
const F=JSON.parse(fs.readFileSync(path.join(D,EP,'film.json'),'utf8'));await p.evaluate(f=>window.loadFilm(f),F);
const out=path.join(D,EP,only?'test':'frames');fs.mkdirSync(out,{recursive:true});const t0=Date.now();
const list=only||[...Array(F.frames).keys()];
for(const i of list){await p.evaluate(i=>window.renderAt(i),i);await p.screenshot({path:`${out}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:90});
 if(!only&&i%200==0)console.log('frame',i,'/',F.frames,Math.round((Date.now()-t0)/1000)+'s');}
await b.close();srv.close();console.log('done',list.length,'frames',Math.round((Date.now()-t0)/1000)+'s')})();
