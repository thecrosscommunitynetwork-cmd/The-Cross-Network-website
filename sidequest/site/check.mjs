// Checks the built site in sidequest/site/dist the way Cloudflare Pages would serve it.
//   node sidequest/site/check.mjs
// For every page in the sitemap it checks: it loads with the security headers on and no
// script errors, it has a title, description, canonical, one h1 and social tags, its
// structured data parses, and every link to this site works. It also checks the crawler
// files and that the page makes no requests to other sites.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const { chromium } = createRequire(import.meta.url)('playwright');
const hdrs = {};
fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split(/\n\/(?:fonts|embed)\//)[0].split('\n').slice(1).forEach(l => { const m = l.match(/^\s+([\w-]+):\s*(.+)$/); if (m) hdrs[m[1]] = m[2]; });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  // no real API here: answer as a signed-out visitor
  if (q.url.startsWith('/api/me')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"signedIn":false}'); }
  if (q.url.startsWith('/api/articles/pins')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"pins":[]}'); } // archive story pins (the worker serves them)
  if (q.url.startsWith('/api/discoveries')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"rows":[],"pics":{}}'); } // daily discoveries (the worker serves them)
  if (q.url.startsWith('/api/cams')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"list":[]}'); } // live cameras (the worker serves them)
  if (q.url.startsWith('/api/hit')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true}'); } // our own statistics
  let f = decodeURIComponent(q.url.split(/[?#]/)[0]); if (f.endsWith('/')) f += 'index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404, { 'content-type': TYPES['.html'], ...hdrs }); return r.end(fs.readFileSync(path.join(DIST, '404.html'))); }
  const embed = f.startsWith('/embed/') ? (() => { const e = { ...hdrs }; delete e['X-Frame-Options']; const m = fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split('\n/embed/*')[1]?.match(/\n\s+Content-Security-Policy:\s*(.+)/); if (m) e['Content-Security-Policy'] = m[1]; return e; })() : hdrs;
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', ...embed }); r.end(fs.readFileSync(p));
}).listen(0);
const BASE = 'http://localhost:' + srv.address().port;
const SITE = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8').match(/Sitemap: (.+)\/sitemap\.xml/)[1];
const urls = [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(SITE, ''));
const dupUrls = urls.filter((u, i) => urls.indexOf(u) !== i);

const R = []; const log = (n, ok, info = '') => { R.push([n, ok ? 'PASS' : 'FAIL', info]); console.log(ok ? 'PASS' : 'FAIL', n, info); };
const br = await chromium.launch(); const ctx = await br.newContext();
// the affiliate script comes from Impact's servers, which this offline check can't reach
await ctx.route(/impactcdn\.com/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
// the street map's pictures come from OpenStreetMap (named in the privacy policy, 30 Dec 2026); this offline check can't reach it
await ctx.route(/^https:\/\/tile\.openstreetmap\.org\//, r => r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
// the site's API isn't here either: place pages get no community photos, except Mesnes Park, which gets two
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const SAMPLE = [{ u: '/api/file/fAAAAAAAAAAAA', title: 'The lucky shoe', by: 'Sam', t: 2 }, { u: '/api/file/fBBBBBBBBBBBB', title: '', by: '', t: 1 }, { u: 'https://evil.example/x.jpg', title: 'x', by: 'x', t: 0 }];
await ctx.route(/\/api\/photos\//, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, photos: r.request().url().endsWith('/api/photos/mesnes') ? SAMPLE : [] }) }));
await ctx.route(/\/api\/file\//, r => r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
const links = new Set(); const outside = new Set();
for (const u of urls) {
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('request', q => { if (!q.url().startsWith(BASE) && !/^https:\/\/[a-z0-9.-]*impactcdn\.com\//.test(q.url()) && !/^https:\/\/tile\.openstreetmap\.org\//.test(q.url()) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) outside.add(q.url()); });
  const res = await pg.goto(BASE + u, { waitUntil: 'load' }); await pg.waitForTimeout(u === '/' ? 1500 : 100);
  const info = await pg.evaluate(() => ({
    title: document.title, desc: document.querySelector('meta[name=description]')?.content || '',
    canon: document.querySelector('link[rel=canonical]')?.href || '', h1: [...document.querySelectorAll('h1')].filter(h => !h.closest('noscript')).length,
    og: !!document.querySelector('meta[property="og:image"]') && !!document.querySelector('meta[property="og:title"]'),
    lang: document.documentElement.lang, ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
    links: [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')),
    imgsNoAlt: [...document.querySelectorAll('img:not([alt])')].length,
  }));
  let ldOk = true; for (const t of info.ld) { try { const o = JSON.parse(t); if (!o['@context'] || !o['@type']) ldOk = false; } catch { ldOk = false; } }
  info.links.forEach(l => { if (!l.startsWith('/api/')) links.add(l.split('#')[0]); }); // /api/ files are served by the worker, not this check
  const bad = [res.status() === 200 ? '' : 'status ' + res.status(), info.title.length >= 10 && info.title.length <= 70 ? '' : 'title length ' + info.title.length,
    info.desc.length >= 50 && info.desc.length <= 300 ? '' : 'description length ' + info.desc.length, info.canon === SITE + u ? '' : 'canonical ' + info.canon,
    info.h1 === 1 ? '' : info.h1 + ' h1s', info.og ? '' : 'no social tags', info.lang === 'en-GB' ? '' : 'lang', ldOk && info.ld.length ? '' : 'structured data',
    info.imgsNoAlt ? info.imgsNoAlt + ' images without alt' : '', errs.length ? 'errors: ' + errs.join(' | ').slice(0, 200) : ''].filter(Boolean);
  log('page ' + u, !bad.length, bad.join('; ') || info.title);
  await pg.close();
}
log('every page address in the sitemap is unique', !dupUrls.length, dupUrls.join(' '));
{ const pg = [...fs.readFileSync(path.join(DIST, 'places/whernside/index.html'), 'utf8').matchAll(/<title>([^<]*)<\/title>/g)][0][1];
  const wh = fs.readFileSync(path.join(DIST, 'places/whernside/index.html'), 'utf8');
  log('place pages have short titles and questions people ask', pg.length <= 60 && wh.includes('<h2>Questions people ask</h2>') && wh.includes('"FAQPage"'), pg); }
for (const l of links) { const r = await fetch(BASE + l); log('link ' + l, r.status === 200, String(r.status)); }
for (const f of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/og.png', '/fonts/PlusJakartaSans.ttf', '/fonts/PlusJakartaSans.woff2']) { const r = await fetch(BASE + f); log('file ' + f, r.status === 200, String(r.status)); }
{ const h = fs.readFileSync(path.join(DIST, 'places', 'mabs-cross', 'index.html'), 'utf8');
  log('place page tells its history and folklore', h.includes('<h2>History</h2>') && h.includes('scheduled monument') && h.includes('<h2>Folklore and legend</h2>') && h.includes('barefoot') && h.includes('href="https://en.wikipedia.org/wiki/Mab\'s_Cross"') && h.indexOf('<h2>History</h2>') < h.indexOf('id="cph"'));
  { const lore = JSON.parse(fs.readFileSync(path.join(DIST, 'lore.json'), 'utf8')); log('lore.json is served with every place\'s story', Object.keys(lore).length > 500 && Array.isArray(lore.mabscross?.h), String(Object.keys(lore).length)); }
  log('heritage place links its official listing', h.includes('historicengland.org.uk/listing/the-list/list-entry/1014719') && h.includes('Open Government Licence'));
  const st = fs.readFileSync(path.join(DIST, 'stories', 'index.html'), 'utf8'), sp = fs.readFileSync(path.join(DIST, 'stories', 'the-battle-of-wigan-lane', 'index.html'), 'utf8');
  log('heritage stories show their sources', st.includes('Battle of Wigan Lane') && st.includes('href="/stories/the-battle-of-wigan-lane/"') && sp.includes('based on <a href=')); }
log('ticketmaster affiliate code on every page', ['index.html', 'stories/index.html', 'places/mabs-cross/index.html'].every(f => fs.readFileSync(path.join(DIST, f), 'utf8').includes('utt.impactcdn.com/P-A5746381-251e-4ec2-8f2b-9203920c885a1.js')));
{ const h = fs.readFileSync(path.join(DIST, 'places', 'damhouse', 'index.html'), 'utf8'); log('heritage place links its own website', h.includes('href="https://www.damhouse.net/"') && h.includes('"sameAs"')); }
{ const pg = await ctx.newPage(); await pg.goto(BASE + '/places/mesnes-park/'); await pg.waitForTimeout(300);
  const c = await pg.evaluate(() => { const s = document.getElementById('cph'); return { shown: !s.hidden, n: s.querySelectorAll('.cph img').length, alt: s.querySelector('.cph img')?.alt || '' }; });
  log('place page shows community photos', c.shown && c.n === 2 && c.alt === 'The lucky shoe, shared by Sam', JSON.stringify(c));
  await pg.goto(BASE + '/places/haigh-hall/'); await pg.waitForTimeout(300);
  log('place with no photos hides the section', await pg.evaluate(() => document.getElementById('cph').hidden)); await pg.close(); }
log('missing page gives 404', (await fetch(BASE + '/nope/')).status === 404);
log('no requests to other sites', !outside.size, [...outside].slice(0, 5).join(' '));
// the app: map, places and a deep link
{
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.goto(BASE + '/#at-pier'); await pg.waitForTimeout(1500);
  // the map needs a free sign-in (Steve, 26 Dec 2026); tests/web.mjs checks that members' links open the place
  log('app deep link asks visitors to sign in', await pg.isVisible('#welcome') && !(await pg.isVisible('#peek')));
  await pg.screenshot({ path: path.join(DIST, '..', 'check-app.png') });
  await pg.goto(BASE + '/#more'); await pg.waitForTimeout(300);
  log('app links to the guide', !!(await pg.$('#v-more a[href="/places/"]')));
  // terms of use at the end of the privacy policy, and a contact link in the footers (Steve, 31 Dec 2026)
  log('app More page has contact and terms links', !!(await pg.$('#v-more .mfoot a[href="#contact"]')) && !!(await pg.$('#v-more .mfoot a[href="#privacy"]')));
  { const pv = fs.readFileSync(path.join(DIST, 'privacy', 'index.html'), 'utf8');
    log('privacy page has the terms of use', pv.includes('Terms of Service, Copyright, Intellectual Property &amp; Data Usage') && (pv.match(/<h3/g) || []).length >= 16 && pv.includes('Effective date: 31 December 2026') && pv.includes('Defence of Britain Archive'));
    log('site footer links to contact and terms', pv.includes('<a href="/#contact">Contact us</a>') && pv.includes('<a href="/privacy/">Privacy and terms</a>')); }
  log('app has no script errors', !errs.length, errs.join(' | ').slice(0, 300));
}
await br.close(); srv.close();
const fails = R.filter(r => r[1] === 'FAIL').length; console.log(`\n${R.length} checks, ${fails} failed`); process.exit(fails ? 1 : 0);
