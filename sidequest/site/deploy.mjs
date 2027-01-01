// Deploys sidequest/site/dist to Cloudflare Pages (project "wigan-side-quest").
//
//   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node sidequest/site/deploy.mjs
//
// Every file is packed into one Pages "_worker.js" that serves them with the headers from
// dist/_headers, so the deploy needs only the API token: no separate asset upload.
// (Wrangler's asset upload uses a short-lived upload token, which some proxies overwrite.)
// Pictures in R2 (31 Dec 2026): Cloudflare refuses a worker over 25 MiB, so on a real deploy every file under /img/ is
// uploaded to the private R2 bucket "magpye-media" (key "site-<sha1>.<ext>", so a changed picture gets a new key) and the
// worker serves it from there. The pictures are uploaded before the new worker goes live.
// Run build.mjs first. Set DRY_RUN=1 to only write the workers: sidequest/site/_worker.js keeps every picture packed in
// (the browser tests use it, with no R2), and _worker.r2.js is the one that goes live (tests/web.mjs checks it too).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(HERE, 'dist');
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const PROJECT = process.env.PAGES_PROJECT || 'wigan-side-quest';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const TEXT = new Set(['.html', '.js', '.css', '.txt', '.xml', '.svg', '.webmanifest', '.json']);

// headers: "/*" applies everywhere; "/fonts/*" adds long caching
const H = { all: {}, fonts: {}, embed: {} }; let cur = null;
for (const l of fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split('\n')) {
  if (l.startsWith('/*')) cur = H.all; else if (l.startsWith('/fonts/')) cur = H.fonts; else if (l.startsWith('/embed/')) cur = H.embed; else if (l.startsWith('/')) cur = null;
  else { const m = l.match(/^\s+([\w-]+):\s*(.+)$/); if (m && cur) cur[m[1]] = m[2]; }
}
const REDIRECTS = Object.fromEntries(fs.readFileSync(path.join(DIST, '_redirects'), 'utf8').split('\n').filter(Boolean).map(l => { const [a, b, c] = l.trim().split(/\s+/); return [a, [b, +c || 301]]; }));

const files = {};
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f), rel = '/' + path.relative(DIST, p).split(path.sep).join('/');
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (!['/_headers', '/_redirects', '/_worker.js'].includes(rel)) {
      const ext = path.extname(p), buf = fs.readFileSync(p);
      files[rel] = { t: TYPES[ext] || 'application/octet-stream', b: TEXT.has(ext) ? 0 : 1, d: TEXT.has(ext) ? buf.toString('utf8') : buf.toString('base64') };
    }
  }
})(DIST);
// The same picture saved under two names (e.g. og.png and og-maggie.png) is packed once and served at both, to stay under
// Cloudflare's 25 MiB worker limit (30 Dec 2026).
const dedupe = fl => { const A = {}, seen = {};
  for (const [rel, f] of Object.entries(fl)) { if (!f.b) continue; const k = f.t + ':' + f.d; if (seen[k]) { A[rel] = seen[k]; delete fl[rel]; } else seen[k] = rel; }
  return A; };
const crypto = await import('node:crypto');
const R2_KEY = buf => 'site-' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20);
const toR2 = all => { const fl = { ...all }, RZ = {}, up = new Map();
  for (const [rel, f] of Object.entries(all)) if (rel.startsWith('/img/') && f.b) {
    const buf = Buffer.from(f.d, 'base64'), key = R2_KEY(buf) + path.extname(rel).toLowerCase();
    RZ[rel] = [f.t, key]; up.set(key, [f.t, buf]); delete fl[rel];
  }
  return { fl, RZ, up }; };

// The website API (sign-in, data, photos) from sidequest/server/web-api.js, inlined into the worker.
const API = fs.readFileSync(path.join(HERE, '..', 'server', 'web-api.js'), 'utf8').replace(/^export /gm, '');

// Full archive articles: only sent by /api/articles to paying members (see web-api.js)
const ARTICLES = fs.readFileSync(path.join(HERE, '..', 'articles.json'), 'utf8');
// The public place list ([name, slug, lat, lng, type]) for /api/places.txt, the list AI helpers read to avoid duplicates
const PLACES_LIST = fs.existsSync(path.join(HERE, 'dist', 'embed', 'places.json')) ? fs.readFileSync(path.join(HERE, 'dist', 'embed', 'places.json'), 'utf8') : '[]';
// Notes for the website AI helper (/api/chat): this site's own pages, plus TheCrossNetwork's as a fallback for when its live copy can't be read
const readJson = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '[]';
const CHAT_KB = readJson(path.join(DIST, 'chat-kb.json')), TCCN_KB = readJson(path.join(HERE, '..', '..', 'tccn', 'site', 'dist', 'chat-kb.json'));
const mk = (F0, A0, RZ0) => `// Generated by sidequest/site/deploy.mjs. Serves The Magpye Map site and its /api.
${API}
globalThis.MAGPYE_ARTICLES=${ARTICLES};
globalThis.MAGPYE_PLACES=${PLACES_LIST};
globalThis.MAGPYE_CHAT_KB=${CHAT_KB};
globalThis.TCCN_CHAT_KB=${TCCN_KB};
const F=${JSON.stringify(F0)};
for(const [a,b] of Object.entries(${JSON.stringify(A0)}))F[a]=F[b];
const H=${JSON.stringify(H)};
const RZ=${JSON.stringify(RZ0)};
const R=${JSON.stringify(REDIRECTS)};
// Place links sometimes get cut short when shared (e.g. /places/lancaster-). Send them to the place they start, or to the list.
const PLACE_PICK={'lancaster':'lancaster-castle'};
const placeGuess=p=>{const part=p.slice(8).split('/')[0].toLowerCase().replace(/[^a-z0-9-]/g,'').replace(/-+$/,'');if(!part)return null;
  if(PLACE_PICK[part])return '/places/'+PLACE_PICK[part]+'/';
  const m=Object.keys(F).filter(k=>k.startsWith('/places/'+part)&&k.endsWith('/index.html')&&k.split('/').length===4);
  return m.length===1?m[0].slice(0,-10):'/places/'};
const bin={};const body=f=>{if(!f.b)return f.d;if(!bin[f.d.length+f.t])bin[f.d.length+f.t]=Uint8Array.from(atob(f.d),c=>c.charCodeAt(0));return bin[f.d.length+f.t]};
export default{async fetch(req,env,ctx){const u=new URL(req.url);let p=decodeURIComponent(u.pathname);
  if(p.startsWith('/api/')){let r;try{r=await handleApi(req,env||{},ctx)}catch(e){r=new Response(JSON.stringify({ok:false,error:'Something went wrong. Please try again.'}),{status:500,headers:{'content-type':'application/json'}})}const h=new Headers(r.headers);for(const[k,v]of Object.entries(H.all))if(!h.has(k))h.set(k,v);return new Response(r.body,{status:r.status,headers:h})}
  if(u.searchParams.has('s')){const v=await countVisit(req,env||{},u);if(v)return v}
  if(R[p])return Response.redirect(new URL(R[p][0],u).toString(),R[p][1]);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{...H.all,allow:'GET, HEAD'}});
  let f=F[p]||F[p.replace(/\\/?$/,'/')+'index.html'];
  if(!f&&!p.endsWith('/')&&F[p+'/index.html'])return Response.redirect(new URL(p+'/'+u.search,u).toString(),301);
  if(!f&&p.startsWith('/places/')){const g=placeGuess(p);if(g)return Response.redirect(new URL(g,u).toString(),301)}
  if(!f&&RZ[p]&&env&&env.MEDIA){const o=await env.MEDIA.get(RZ[p][1]).catch(()=>null);if(o)return new Response(req.method==='HEAD'?null:o.body,{status:200,headers:{...H.all,'content-type':RZ[p][0],'cache-control':'public, max-age=2592000'}})}
  const st=f?200:404;if(!f)f=F['/404.html'];
  const h={...H.all,'content-type':f.t,'cache-control':p.startsWith('/fonts/')?(H.fonts['Cache-Control']||'public, max-age=31536000'):f.t.startsWith('text/html')?'public, max-age=300':/\.(webp|png|svg|jpg)$/.test(p)?'public, max-age=2592000':'public, max-age=86400'};
  if(p.startsWith('/embed/')){delete h['X-Frame-Options'];Object.assign(h,H.embed)}
  return new Response(req.method==='HEAD'?null:body(f),{status:st,headers:h})}};
`;
const packed = { ...files }, worker = mk(packed, dedupe(packed), {});
const { fl, RZ, up } = toR2(files), live = mk(fl, dedupe(fl), RZ);
fs.writeFileSync(path.join(HERE, '_worker.js'), worker);
fs.writeFileSync(path.join(HERE, '_worker.r2.js'), live);
const MiB = n => (n / 1048576).toFixed(1) + ' MiB';
console.log('Packed', Object.keys(files).length, 'files into _worker.js,', Math.round(worker.length / 1024), 'KB; live worker', MiB(live.length), 'with', up.size, 'pictures in R2');
// Cloudflare's limit is 25 MiB; stop at 24 so there is always room to fix things
if (live.length > 24 * 1048576) { console.error('The live worker is ' + MiB(live.length) + ', too close to Cloudflare\'s 25 MiB limit. Move more files to R2 first.'); process.exit(1); }
if (process.env.DRY_RUN) process.exit(0);
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }

// pictures first, so the new worker never points at a picture R2 doesn't have yet
{ const list = [...up], fail = []; let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < list.length) { const [key, [t, buf]] = list[i++];
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/r2/buckets/magpye-media/objects/${key}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': t }, body: buf }).catch(e => ({ ok: false, status: e.message }));
    const j = r.ok ? await r.json().catch(() => ({})) : {};
    if (!r.ok || !j.success || +(j.result && j.result.size) !== buf.length) fail.push(key + ' (' + r.status + ')'); } }));
  if (fail.length) { console.error('R2 did not take', fail.length, 'pictures, so nothing was deployed:', fail.slice(0, 5).join(', ')); process.exit(1); }
  console.log('Pictures in R2:', list.length); }

const fd = new FormData();
fd.append('manifest', '{}');
fd.append('branch', 'main');
fd.append('_worker.js', new Blob([live], { type: 'application/javascript+module' }), '_worker.js');
const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments`, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: fd });
const j = await res.json().catch(() => ({}));
if (!j.success) { console.error('Deploy failed:', res.status, JSON.stringify(j.errors || j).slice(0, 500)); process.exit(1); }
console.log('Deployed:', j.result.url, '\nLive at: https://' + PROJECT + '.pages.dev');
// check a few pictures come back from the new deployment
{ const some = Object.keys(RZ).filter((_, k) => k % Math.max(1, Math.floor(Object.keys(RZ).length / 5)) === 0).slice(0, 5); let bad = 0;
  for (let t = 0; t < 6; t++) { bad = 0; for (const p of some) { const r = await fetch(j.result.url + p).catch(() => null); if (!r || r.status !== 200 || !/^image\//.test(r.headers.get('content-type') || '')) bad++; } if (!bad) break; await new Promise(r => setTimeout(r, 10000)); }
  console.log(bad ? 'WARNING: ' + bad + ' of ' + some.length + ' pictures did not load from the new deployment.' : 'Pictures load from R2: ' + some.length + ' checked.'); }
