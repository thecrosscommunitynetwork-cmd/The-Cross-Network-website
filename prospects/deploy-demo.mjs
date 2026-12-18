// Puts one prospect demo folder online as a private, noindex preview on Cloudflare Pages.
//   node prospects/deploy-demo.mjs <folder> <branch>
// Address: https://<branch>.wigan-side-quest.pages.dev  (does not touch the live Magpye Map).
import fs from 'node:fs';
import path from 'node:path';
const [dir, branch] = process.argv.slice(2);
if (!dir || !/^[a-z0-9-]+$/.test(branch || '')) { console.error('Usage: node deploy-demo.mjs <folder> <branch>'); process.exit(1); }
const T = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const files = {};
for (const f of ['index.html', ...fs.readdirSync(dir).filter(f => /^logo.*\.(png|svg)$/.test(f))]) {
  const buf = fs.readFileSync(path.join(dir, f)), t = T[path.extname(f)], bin = !t.startsWith('text');
  files['/' + f] = { t, b: bin ? 1 : 0, d: bin ? buf.toString('base64') : buf.toString('utf8') };
}
const worker = `const F=${JSON.stringify(files)};const bin={};
export default{async fetch(req){const u=new URL(req.url);const p=u.pathname==='/'?'/index.html':u.pathname;const f=F[p];
const h={'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
if(!f)return new Response('Not found',{status:404,headers:h});
const body=f.b?(bin[p]||(bin[p]=Uint8Array.from(atob(f.d),c=>c.charCodeAt(0)))):f.d;
return new Response(body,{headers:{...h,'content-type':f.t,'cache-control':'public, max-age=300'}})}};`;
const fd = new FormData();
fd.append('manifest', '{}'); fd.append('branch', branch);
fd.append('_worker.js', new Blob([worker], { type: 'application/javascript+module' }), '_worker.js');
const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/wigan-side-quest/deployments`, { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN }, body: fd });
const j = await res.json().catch(() => ({}));
if (!j.success) { console.error('Deploy failed:', res.status, JSON.stringify(j.errors || j).slice(0, 400)); process.exit(1); }
console.log('Live at: https://' + branch + '.wigan-side-quest.pages.dev', '(' + j.result.environment + ')');
