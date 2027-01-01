// Checks the built TCCN site: links, images, SEO tags, redirects and the interactive parts.
//   node tccn/site/build.mjs && DRY_RUN=1 node tccn/site/deploy.mjs && node tccn/site/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: W } = await import(pathToFileURL(path.join(HERE, '_worker.js')).href);
const get = (u, host = 'thecrossnetwork.co.uk') => W.fetch(new Request(`https://${host}${u}`));
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('FAIL', name); } };

// ---- every page: title, description, canonical, one h1, JSON-LD parses, internal links and images resolve
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p); } })(path.join(HERE, 'dist'));
const seen = new Set();
for (const file of pages) {
  const rel = '/' + path.relative(path.join(HERE, 'dist'), file).replace(/index\.html$/, '').replace(/\/$/, '');
  const h = fs.readFileSync(file, 'utf8');
  ok(/<title>[^<]{10,}<\/title>/.test(h), `${rel} has a title`);
  const d = h.match(/<meta name="description" content="([^"]*)"/);
  if (!rel.endsWith('404.html')) ok(d && d[1].length >= 30 && d[1].length <= 200, `${rel} has a 30-200 char description`);
  ok((h.match(/<h1[ >]/g) || []).length === 1, `${rel} has exactly one h1`);
  if (!rel.endsWith('404.html')) ok(h.includes(`<link rel="canonical" href="https://thecrossnetwork.co.uk${rel || '/'}">`), `${rel} canonical`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) { try { JSON.parse(m[1]); pass++; } catch { ok(false, `${rel} JSON-LD parses`); } }
  ok(!/<img(?![^>]*\balt=)[^>]*>/.test(h), `${rel} every image has alt`);
  ok(!/<script(?![^>]*(src=|application\/ld\+json))/.test(h) && !/ on[a-z]+="/.test(h) && !/ style="/.test(h), `${rel} no inline script or style (CSP)`);
  for (const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const u = m[1]; if (seen.has(u)) continue; seen.add(u);
    const r = await get(u);
    ok(r.status === 200, `${rel} links to ${u} (${r.status})`);
  }
}
ok(pages.length >= 23, 'at least 23 pages built');
const rt = await (await get('/roots')).text();
ok(rt.includes('The Cross family') && rt.includes('Furness Abbey') && rt.includes('10th century') && rt.includes('Find a Grave') && rt.includes('FamilySearch'), 'Roots page tells the family history story');
ok(rt.includes('isn’t affiliated'), 'Roots page says TCCN is independent of Ancestry and FamilySearch');
ok((await (await get('/')).text()).includes('href="/roots#surname"'), 'home page links to Roots surname certificates');
{ const md = await (await get('/media')).text(), ids = [...md.matchAll(/<figure class="fbv[^"]*" id="video-([^"]+)"><div class="([^"]+)"/g)];
  ok(ids.length >= 2 && ids[0][1] === 'HuDkEFwo0aY' && ids[1][1] === '7aO6xffnEEo' && ids[0][2] === ids[1][2] && md.includes('i.ytimg.com/vi/7aO6xffnEEo/maxresdefault.jpg') && md.includes('Devil’s Tunnel, Lower Ince'),
    'Media page: Devil’s Tunnel film is second in Films we’ve made, the same size as Pretoria Pit, with its own cover picture'); }
{ const h = await (await get('/')).text(); ok(/class="card netc" href="https:\/\/vcfse\.co\.uk"[^>]*><img src="\/img\/vcfse-logo\.webp"/.test(h), 'home page VCFSE Wigan Hub card shows the VCFSE Connect logo'); }
// the join pop-up never catches a tap inside the AI chat box (Steve, 1 Jan 2027: the chat got stuck under it)
{ const js = await (await get('/app.js')).text(); ok(/closest\('[^']*\.aichat[^']*'\)/.test(js), 'join pop-up leaves taps inside the chat box alone'); }
// Journal (1 Jan 2027): the 30 top questions are answered in 5 posts, each with question data for Google, and no post shows raw [text](link) markdown
{ const QS = { 'websites-and-google-questions-answered': 8, 'drone-roof-check-questions-answered': 4, 'printing-logos-and-video-questions-answered': 9, 'cic-and-surname-questions-answered': 3, 'wigan-heritage-and-days-out-questions-answered': 6 };
  let n = 0, bad = [];
  for (const [s, want] of Object.entries(QS)) { const h = await (await get('/journal/' + s)).text(), got = (h.match(/"@type":"Question"/g) || []).length; n += got; if (got !== want || !h.includes('"FAQPage"')) bad.push(s + ' ' + got); }
  ok(n === 30 && !bad.length, 'Journal answers all 30 top questions, with FAQ data on each post ' + bad.join(', '));
  const jr = await (await get('/journal')).text(), slugs = [...new Set([...jr.matchAll(/href="\/journal\/([a-z0-9-]+)"/g)].map(m => m[1]))], raw = [];
  for (const s of slugs) { const h = await (await get('/journal/' + s)).text(); if (/\]\((https:\/\/|\/)/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) raw.push(s); }
  ok(slugs.length >= 16 && !raw.length, 'no Journal post shows raw markdown links ' + raw.join(', ')); }
ok(rt.includes('From £29.99') && rt.includes('"@type":"Service"') && rt.includes('"price":"29.99"'), 'Roots page shows the surname certificate price, marked up for search engines');

// ---- worker behaviour
ok((await get('/nope')).status === 404, 'unknown page is 404');
const red = await get('/blog'); ok(red.status === 301 && red.headers.get('location') === '/journal', '/blog redirects to /journal');
ok((await get('/services/drone')).headers.get('location') === '/drone-services', 'old drone address redirects');
ok((await get('/journal/')).headers.get('location') === '/journal', 'trailing slash redirects');
ok((await get('/x', 'www.thecrossnetwork.co.uk')).headers.get('location') === 'https://thecrossnetwork.co.uk/x', 'www redirects to bare domain');
ok(!(await get('/')).headers.get('x-robots-tag'), 'live domain can be indexed');
ok(/noindex/.test((await get('/', 'tccn-preview.wigan-side-quest.pages.dev')).headers.get('x-robots-tag')), 'test address is noindex');
ok(/frame-ancestors 'none'/.test((await get('/')).headers.get('content-security-policy')), 'CSP header set');
ok((await get('/img/hero.webp')).headers.get('content-type') === 'image/webp', 'images served as webp');
const sm = await (await get('/sitemap.xml')).text();
ok(sm.includes('/journal/drone-mapping-explained') && sm.includes('/questions') && !sm.includes('404'), 'sitemap lists pages, not the 404');
{ const n = fs.readdirSync(path.join(HERE, '..', 'content', 'journal')).filter(f => f.endsWith('.md')).length; ok((await (await get('/rss.xml')).text()).split('<item>').length === n + 1, `RSS has ${n} posts`); }
const q = await (await get('/questions')).text();
ok((q.match(/data-q>/g) || []).length >= 30, 'Q&A page has 30+ questions');
ok(q.includes('"@type":"FAQPage"'), 'Q&A page marked up for search engines');
ok((await (await get('/design-print')).text()).includes('/img/tote-adhd.webp'), 'new tote photos in the portfolio');
for (const s of ['drone-roof-survey-guide', 'community-support-dog-haigh-hall-gates-huts-opening', 'one-year-in-and-were-only-just-getting-started', 'drone-mapping-explained'])
  ok((await get('/journal/' + s)).status === 200, `journal post ${s} kept at its old address`);
const yr = await (await get('/journal/one-year-in-and-were-only-just-getting-started')).text();
ok(yr.includes('Here’s to year two') && yr.includes('~ Steven'), 'journal post text carried over in full');

// ---- interactive parts in a real browser
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.execPath, '../../lib/node_modules/playwright'))); }
const http = await import('node:http');
const srv = http.createServer(async (req, res) => { const r = await W.fetch(new Request('http://localhost' + req.url)); res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); }).listen(0);
const base = `http://localhost:${srv.address().port}`;
// Hard stop: every request except localhost goes to a dead proxy, so a test can never reach the live sites (and send a
// real enquiry), even if one of the page.route() stand-ins below misses an address.
const browser = await chromium.launch({ proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost' } });
// ---- the enquiry funnel, as a first-time visitor on a phone: nothing may stand between them and sending an enquiry
{
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
  const fresh = async (reply = { status: 200, body: '{"ok":true,"mailed":true}' }) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), leads = [], acts = [], errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', async r => {
      const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (u.endsWith('/api/hit')) { const b = JSON.parse(r.request().postData()); if (b.ev === 'act') acts.push(b.a); return r.fulfill({ status: 200, headers: cors, body: '{"ok":true}' }); }
      if (u.endsWith('/tccn/lead')) { leads.push(JSON.parse(r.request().postData())); return r.fulfill({ contentType: 'application/json', headers: cors, ...reply }); }
      return r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: '{"ok":true,"hold":false,"pay":{},"reviews":[],"sites":[]}' });
    });
    return { c, p, leads, acts, errs, join: () => p.isVisible('dialog.join') };
  };
  const fill = async p => { await p.fill('[data-lead] [name=first]', 'Jo'); await p.fill('[data-lead] [name=email]', 'jo@example.org'); await p.check('[data-lead] [name=agree]'); };
  const send = '[data-lead] button[type=submit]';
  { // from a service page: the right box is already ticked
    const { c, p, leads, acts, errs, join } = await fresh();
    await p.goto(base + '/web-design'); await p.click('.band a[href^="/get-started"]'); await p.waitForURL('**/get-started?need=websites');
    ok(!(await join()), 'funnel: "Start a project" goes straight through on a first click');
    ok(await p.isVisible('[data-lead-2]') && !(await p.isVisible('[data-lead-1]')) && (await p.textContent('[data-lead-picked]')).includes('A website'), 'funnel: opens on your details with the website box ticked');
    await p.click(send); ok(await p.isVisible('[data-lead-err2]') && !leads.length, 'funnel: asks for missing details');
    await fill(p); await p.selectOption('[data-lead] [name=when]', 'month'); await p.click(send); await p.waitForSelector('[data-lead-done]:not([hidden])');
    ok(leads.length === 1 && leads[0].needs.join() === 'websites' && leads[0].when === 'month' && leads[0].src === '/web-design', 'funnel: sends one enquiry with need, timing and the page they came from');
    ok(!(await join()) && (await p.textContent('[data-lead-done]')).includes('Thank you, Jo') && !(await p.isVisible('[data-lead]')), 'funnel: thank-you with next steps, no pop-up');
    ok(acts.includes('go:start') && acts.includes('enquire:sent'), 'funnel: steps are counted');
    await p.click('[data-join-open]'); ok(await join(), 'funnel: joining is offered after the enquiry is sent');
    ok(!errs.length, 'funnel: no script errors ' + errs.join()); await c.close();
  }
  { // straight from an advert, nothing picked yet
    const { c, p, leads } = await fresh();
    await p.goto(base + '/get-started?s=advert'); ok(await p.isVisible('[data-lead-1]') && !(await p.isVisible('[data-lead-2]')), 'funnel: starts at step 1 with nothing picked');
    await p.click('[data-lead-next]'); ok(await p.isVisible('[data-lead-err1]'), 'funnel: asks for at least one pick');
    await p.click('.need:has([value=media])'); await p.click('.need:has([value=other])'); await p.click('[data-lead-next]');
    await p.click('[data-lead-back]'); ok(await p.isVisible('[data-lead-1]'), 'funnel: can go back and change'); await p.click('[data-lead-next]');
    await fill(p); await p.click(send); await p.waitForSelector('[data-lead-done]:not([hidden])');
    ok(leads[0].needs.join() === 'media,other' && leads[0].src === 'advert', 'funnel: advert source and both picks are sent');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'funnel: fits a phone'); ok(!(await p.isVisible('[data-netsw]')), 'funnel: the network switch does not cover the Send button'); await c.close();
  }
  { // the server refuses: say so, keep what they typed
    const { c, p } = await fresh({ status: 400, body: '{"ok":false,"error":"Please remove links."}' });
    await p.goto(base + '/get-started?need=drone'); await fill(p); await p.click(send); await p.waitForSelector('[data-lead-err2]:not([hidden])');
    ok((await p.textContent('[data-lead-err2]')).includes('remove links') && await p.inputValue('[data-lead] [name=first]') === 'Jo' && await p.isEnabled(send), 'funnel: a refused enquiry explains why and can be sent again'); await c.close();
  }
  { // without scripts every field is there
    const c = await browser.newContext({ javaScriptEnabled: false }), p = await c.newPage(); await p.goto(base + '/get-started');
    ok(await p.isVisible('[data-lead-1]') && await p.isVisible('[data-lead-2]') && await p.isVisible(send), 'funnel: every step shows without scripts'); await c.close();
  }
}
// ---- "Join our network" pop-up (in a fresh browser, as a first-time visitor)
{
  const jp = await browser.newPage({ viewport: { width: 390, height: 844 } }), jerrs = []; jp.on('pageerror', e => jerrs.push(e.message));
  const sent = [];
  await jp.route('https://themagpyemap.co.uk/api/hit', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }));
  await jp.route('https://themagpyemap.co.uk/api/tccn/**', async r => {
    const u = r.request().url(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.endsWith('/join')) { sent.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: '{"ok":true}' }); }
    if (u.endsWith('/verify')) { const b = JSON.parse(r.request().postData()); return r.fulfill({ status: b.code === '123456' ? 200 : 400, contentType: 'application/json', headers: cors, body: b.code === '123456' ? JSON.stringify({ ok: true, first: 'Jo', already: false, callme: !!(sent.at(-1) || {}).callme }) : '{"ok":false,"error":"That code isn’t right."}' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: '{"ok":true,"hold":false,"pay":{},"reviews":[]}' });
  });
  await jp.goto(base + '/'); await jp.waitForTimeout(300);
  ok(!(await jp.isVisible('dialog.join')) && await jp.isVisible('h1'), 'the first page is open without joining');
  await jp.click('footer a[href="/drone-services"]'); await jp.waitForTimeout(300);
  ok(await jp.isVisible('dialog.join') && new URL(jp.url()).pathname === '/', 'first click asks to join, and waits');
  ok((await jp.textContent('dialog.join')).includes('not just leaving an email') && (await jp.textContent('dialog.join')).includes('TheMagpyeMap.co.uk'), 'pop-up explains it is a network, including The Magpye Map');
  await jp.click('dialog.join [data-join-1] [data-join-skip]'); await jp.waitForURL('**/drone-services');
  ok(new URL(jp.url()).pathname === '/drone-services', '"Not now" carries on to where they clicked');
  await jp.click('footer a[href="/events"]'); await jp.waitForURL('**/events');
  ok(!(await jp.isVisible('dialog.join')), 'asked once per visit, not on every click');
  // the big green network switch: visitors see the list locked, with a way to join
  ok(await jp.isVisible('[data-netsw]') && await jp.evaluate(() => document.querySelector('[data-netsw]').classList.contains('lk')), 'network switch shows, locked, for visitors');
  const sb = await jp.$eval('[data-netsw]', el => { const r = el.getBoundingClientRect(); return { mid: Math.abs(r.left + r.width / 2 - innerWidth / 2), bottom: innerHeight - r.bottom }; });
  ok(sb.mid < 2 && sb.bottom < 40, 'network switch sits in the middle at the bottom: ' + JSON.stringify(sb));
  await jp.click('[data-netsw]'); await jp.waitForTimeout(200);
  const lt = await jp.textContent('[data-netlist]');
  ok(await jp.isVisible('dialog.netd') && lt.includes('The Magpye Map') && lt.includes('🔒 Members') && lt.includes('You’re here') && !(await jp.$('[data-netlist] a')), 'locked list for visitors: ' + lt.slice(0, 120));
  await jp.click('[data-netjoin]'); await jp.waitForTimeout(200);
  ok(!(await jp.isVisible('dialog.netd')) && await jp.isVisible('dialog.join [data-join-1]'), '"Join free" opens the join form');
  await jp.click('dialog.join [data-join-1] [data-join-skip]'); await jp.waitForTimeout(200);
  ok(!(await jp.isVisible('dialog.join')) && new URL(jp.url()).pathname === '/events', 'closing the join form stays on the page');
  // a new visitor joins
  await jp.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await jp.goto(base + '/'); await jp.click('footer a[href="/roots"]'); await jp.waitForTimeout(200);
  await jp.click('dialog.join button[value=join]');
  ok(await jp.isVisible('dialog.join [data-join-1] [data-join-err]'), 'join form asks for missing details');
  await jp.fill('dialog.join input[name=first]', 'Jo'); await jp.fill('dialog.join input[name=last]', 'Pye'); await jp.fill('dialog.join input[name=email]', 'jo@example.org');
  await jp.check('dialog.join input[name=age16]'); await jp.check('dialog.join input[name=agree]'); await jp.click('dialog.join .join-int label:has(input[value=heritage])');
  // a call back is optional: the phone box only appears when it's ticked, and then a number is needed (Steve, 1 Jan 2027)
  ok(!(await jp.isVisible('dialog.join input[name=phone]')) && (await jp.textContent('dialog.join .join-call')).includes('mostly reply by email'), 'join form offers a call back, phone box hidden until ticked');
  await jp.check('dialog.join input[name=callme]'); await jp.click('dialog.join button[value=join]'); await jp.waitForTimeout(200);
  ok(await jp.isVisible('dialog.join input[name=phone]') && (await jp.textContent('dialog.join [data-join-1] [data-join-err]')).includes('phone number'), 'ticking call back asks for a phone number');
  await jp.fill('dialog.join input[name=phone]', '07700 900123');
  await jp.click('dialog.join button[value=join]'); await jp.waitForTimeout(300);
  ok(await jp.isVisible('dialog.join [data-join-2]') && sent.at(-1).email === 'jo@example.org' && sent.at(-1).interests.join() === 'heritage' && sent.at(-1).mkt === false && sent.at(-1).callme === true && sent.at(-1).phone === '07700 900123', 'join sends details (with the call back number) and asks for the email code');
  await jp.fill('dialog.join input[name=code]', '000000'); await jp.click('dialog.join button[value=verify]'); await jp.waitForTimeout(300);
  ok(await jp.isVisible('dialog.join [data-join-2] [data-join-err]'), 'a wrong code is explained');
  await jp.fill('dialog.join input[name=code]', '123456'); await jp.click('dialog.join button[value=verify]'); await jp.waitForTimeout(300);
  ok((await jp.textContent('[data-join-welcome]')).includes('Welcome to the network, Jo'), 'confirmed members are welcomed');
  ok(await jp.isVisible('[data-join-called]') && (await jp.textContent('[data-join-called]')).includes('call back'), 'members who asked for a call back are told we will ring');
  await jp.click('[data-join-done]'); await jp.waitForURL('**/roots');
  ok(new URL(jp.url()).pathname === '/roots', 'members carry on to where they clicked');
  await jp.evaluate(() => sessionStorage.clear()); await jp.goto(base + '/'); await jp.click('footer a[href="/events"]'); await jp.waitForURL('**/events');
  ok(await jp.evaluate(() => localStorage.getItem('tccn-join')) === 'member', 'members are never asked again');
  // members: the switch opens the other sites
  await jp.click('[data-netsw]'); await jp.waitForTimeout(200);
  ok(!(await jp.evaluate(() => document.querySelector('[data-netsw]').classList.contains('lk'))) && await jp.getAttribute('[data-netlist] a[data-net="mm"]', 'href') === 'https://themagpyemap.co.uk' && (await jp.textContent('[data-netlist]')).includes('Coming soon') && !(await jp.isVisible('[data-netjoin]')), 'members can switch to the other sites');
  await jp.keyboard.press('Escape'); await jp.waitForTimeout(150);
  ok(!(await jp.isVisible('dialog.netd')), 'switch closes with Escape');
  ok(jerrs.length === 0, 'no errors in the join pop-up: ' + jerrs.join(' | '));
  await jp.close();
}

const pg = await browser.newPage({ viewport: { width: 390, height: 844 } });
await pg.addInitScript(() => { try { localStorage.setItem('tccn-join', 'member'); } catch {} });
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
const nav = []; await pg.route(/wa\.me|^mailto:/, r => { nav.push(r.request().url()); r.abort(); });
// HOLD status and Stripe Payment Link come from the Magpye Map API: stand in for it here
let status = { ok: true, hold: false, msg: '', pay: {} };
await pg.route('https://themagpyemap.co.uk/api/tccn/status', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(status) }));
let reviews = [];
const hits = [], ideas = [];
await pg.route('https://themagpyemap.co.uk/api/hit', r => { hits.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }); });
await pg.route('https://themagpyemap.co.uk/api/tccn/suggest', r => { ideas.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }); });
await pg.route('https://themagpyemap.co.uk/api/tccn/network', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, sites: [{ id: 'tc', name: 'The Cross Network', url: 'https://thecrossnetwork.co.uk', about: 'Home', icon: '✚' }, { id: 'roots', name: 'Roots', url: 'https://roots.example', about: 'Family history', icon: '🌳' }] }) }));
await pg.route('https://themagpyemap.co.uk/api/tccn/reviews', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, reviews }) }));
await pg.goto(base + '/'); await pg.waitForTimeout(300);
ok(await pg.isHidden('[data-reviews]'), 'no feedback section until something is published');
reviews = [{ name: 'Jo P.', stars: 4, text: 'Lovely <b>work</b>, framed it!', item: 'Surname certificate', t: 1 }];
await pg.goto(base + '/roots'); await pg.waitForTimeout(300);
ok(await pg.isVisible('[data-reviews]') && (await pg.textContent('.review blockquote')) === '“Lovely <b>work</b>, framed it!”' && (await pg.getAttribute('.review .stars', 'aria-label')) === '4 out of 5 stars', 'published feedback shows, as plain text');
reviews = [];


await pg.goto(base + '/drone-services');
ok(await pg.isHidden('#mnav'), 'mobile menu starts closed');
await pg.click('.menu-b'); ok(await pg.isVisible('#mnav'), 'mobile menu opens');
await pg.click('.menu-b');
ok(await pg.textContent('[data-est-price]') === '£99', 'estimator starts at £99');
await pg.selectOption('[data-est] select[name=job]', { label: 'Large-site mapping' });
ok(await pg.textContent('[data-est-price]') === '£1,250', 'estimator updates price');
await pg.selectOption('[data-est] select[name=miles]', '1');
ok((await pg.textContent('[data-est-price]')).includes('travel'), 'estimator adds travel beyond 10 miles');
await pg.fill('[data-est] input[name=where]', 'WN2');
await pg.click('[data-est] button[type=submit]'); await pg.waitForTimeout(200);
ok(nav.some(u => decodeURIComponent(u).includes('Large-site mapping') && decodeURIComponent(u).includes('WN2')), 'estimator sends details to WhatsApp');
await pg.goto(base + '/drone-services');
await pg.click('[data-gallery] .g-it >> nth=1');
ok(await pg.isVisible('dialog.lb'), 'gallery opens a large view');
const s1 = await pg.getAttribute('dialog.lb img', 'src'); await pg.keyboard.press('ArrowRight');
ok(await pg.getAttribute('dialog.lb img', 'src') !== s1, 'arrow key moves to next photo');
await pg.keyboard.press('Escape'); ok(!(await pg.isVisible('dialog.lb')), 'Escape closes the large view');

await pg.goto(base + '/design-print');
await pg.click('[data-filter="Totes"]');
ok((await pg.$$('.g-it:not([hidden])')).length === 7, 'portfolio filter shows the 7 tote photos');

await pg.goto(base + '/contact?s=print');
ok(await pg.isChecked('input[value=print]'), 'contact form picks the topic from the link');
await pg.click('button[value=wa]');
ok(await pg.isVisible('.form-err'), 'contact form asks for missing details');
await pg.fill('input[name=name]', 'Sam'); await pg.fill('textarea[name=msg]', '20 tote bags for a fundraiser');
nav.length = 0; await pg.click('button[value=wa]'); await pg.waitForTimeout(200);
ok(nav.some(u => decodeURIComponent(u).includes('Sam') && decodeURIComponent(u).includes('Design, clothing or print')), 'contact form opens WhatsApp with the message');

await pg.route(/buy\.stripe\.com/, r => { nav.push(r.request().url()); r.abort(); });
await pg.goto(base + '/roots'); await pg.waitForTimeout(300);
ok(await pg.isHidden('[data-pay]') && await pg.isHidden('[data-holdbar]'), 'no pay button or busy notice until a Payment Link is set');
status = { ok: true, hold: false, msg: '', pay: { cert: 'https://buy.stripe.com/test_abc123' } };
await pg.goto(base + '/roots'); await pg.waitForTimeout(300);
ok(await pg.isVisible('[data-pay]') && await pg.isVisible('[data-paynote]'), 'pay button shows once a Payment Link is set');
await pg.fill('[data-surname] input[name=surname]', "O'Brien Smith"); nav.length = 0;
await pg.click('[data-pay]'); await pg.waitForTimeout(300);
ok(nav.some(u => /^https:\/\/buy\.stripe\.com\/test_abc123\?client_reference_id=jcert-o-brien-smith-[a-z0-9]+$/.test(u)), 'pay button opens Stripe with the surname reference: ' + nav.join(' '));
status = { ok: true, hold: true, msg: 'Back to normal on Monday.', pay: { cert: 'https://buy.stripe.com/test_abc123' } };
await pg.goto(base + '/roots'); await pg.waitForTimeout(300);
ok(await pg.isVisible('[data-holdbar]') && (await pg.textContent('[data-holdbar]')).includes('Back to normal on Monday.'), 'HOLD shows the busy notice');
ok(await pg.isHidden('[data-pay]') && await pg.isVisible('[data-holdnote]') && await pg.isVisible('[data-surname] button[value=wa]'), 'HOLD pauses payments but messages still work');
await pg.goto(base + '/contact'); await pg.waitForTimeout(300);
ok(await pg.isVisible('[data-holdbar]') && await pg.isVisible('button[value=wa]'), 'HOLD notice shows on every page and the contact form stays open');
status = { ok: true, hold: false, msg: '', pay: {} };

await pg.goto(base + '/roots');
await pg.click('[data-surname] button[value=wa]');
ok(await pg.isVisible('[data-surname] .form-err'), 'surname form asks for a surname');
await pg.fill('[data-surname] input[name=surname]', 'Cross'); await pg.fill('[data-surname] input[name=for]', 'Jo Cross');
nav.length = 0; await pg.click('[data-surname] button[value=wa]'); await pg.waitForTimeout(200);
ok(nav.some(u => decodeURIComponent(u).includes('Surname: Cross') && decodeURIComponent(u).includes('Jo Cross')), 'surname form opens WhatsApp with the order');

await pg.goto(base + '/questions');
await pg.fill('[data-qsearch]', 'roof');
const shown = await pg.$$eval('[data-q]', ds => ds.filter(d => !d.hidden).length);
ok(shown >= 1 && shown < 10, 'Q&A search narrows the list');
ok(pg.url().includes('q=roof'), 'Q&A search is shareable in the address');
await pg.fill('[data-qsearch]', 'zzzzqqq'); ok(await pg.isVisible('[data-qnone]'), 'Q&A shows "no matches" help');
await pg.fill('[data-qsearch]', ''); await pg.click('[data-qfilter="print"]');
ok(await pg.$$eval('[data-qgroup]', gs => gs.filter(g => !g.hidden).map(g => g.dataset.qgroup).join()) === 'print', 'Q&A topic filter');

// ---- the network switch uses the live list staff edit on the Magpye Map
{
  await pg.goto(base + '/about'); await pg.waitForTimeout(400); await pg.click('[data-netsw]'); await pg.waitForTimeout(200);
  ok(await pg.getAttribute('[data-netlist] a[data-net="roots"]', 'href') === 'https://roots.example' && !(await pg.$('[data-netlist] a[data-net="tc"]')), 'switch shows the live list, with this site marked');
  await pg.keyboard.press('Escape');
}
// ---- our own website statistics: totals only, opt-out on the privacy page, and the community suggestions form
{
  hits.length = 0;
  await pg.evaluate(() => sessionStorage.clear());
  await pg.goto(base + '/roots'); await pg.waitForTimeout(300);
  ok(hits.some(h => h.site === 'tc' && h.path === '/roots' && h.first === true && ['mobile', 'tablet', 'desktop'].includes(h.dev)), 'page view counted as a new visit');
  await pg.goto(base + '/contact'); await pg.waitForTimeout(300);
  ok(hits.some(h => h.path === '/contact' && h.first === false), 'next page in the same visit is not a new visit');
  ok(!hits.some(h => JSON.stringify(h).match(/cookie|userAgent|email/i)), 'statistics carry no personal details');
  await pg.goto(base + '/questions?q=zzqqxx'); await pg.waitForTimeout(2000);
  ok(hits.some(h => h.ev === 'search' && h.q === 'zzqqxx' && h.hits === 0), 'Q&A search with no answer is counted');
  // suggestions form on the Contact page
  await pg.goto(base + '/contact#ideas'); await pg.waitForTimeout(200);
  ok(await pg.isVisible('form[data-suggest]'), 'community suggestions form on the Contact page');
  await pg.click('form[data-suggest] button[type=submit]');
  ok(await pg.isVisible('form[data-suggest] .form-err'), 'suggestion needs a sentence');
  await pg.click('form[data-suggest] label:has(input[value=idea])');
  await pg.fill('form[data-suggest] [name=area]', 'Ince'); await pg.fill('form[data-suggest] [name=text]', 'A youth club in Ince would help a lot');
  await pg.fill('form[data-suggest] [name=email]', 'bad'); await pg.click('form[data-suggest] button[type=submit]');
  ok((await pg.textContent('form[data-suggest] .form-err')).includes('email'), 'suggestion checks the email if given');
  await pg.fill('form[data-suggest] [name=email]', ''); await pg.click('form[data-suggest] button[type=submit]'); await pg.waitForTimeout(400);
  ok(await pg.isVisible('form[data-suggest] .form-ok') && ideas.length === 1 && ideas[0].kind === 'idea' && ideas[0].area === 'Ince' && ideas[0].email === '', 'suggestion sent to the team: ' + JSON.stringify(ideas));
  ok(hits.some(h => h.ev === 'act' && h.a === 'suggestion'), 'suggestion counted as an action');
  ok(await pg.isVisible('footer a[href="/contact#ideas"]'), 'footer links to suggestions');
  // privacy page explains it and lets visitors turn it off
  await pg.goto(base + '/privacy');
  const pt = await pg.textContent('main');
  ok(pt.includes('don’t collect private information') && pt.includes('no Google Analytics') && pt.includes('country and region'), 'privacy page explains what we count');
  await pg.click('[data-nostats]');
  ok((await pg.textContent('[data-nostats]')).includes('off on this device'), 'statistics can be turned off');
  hits.length = 0; await pg.goto(base + '/about'); await pg.waitForTimeout(300);
  ok(hits.length === 0, 'nothing is counted after turning statistics off');
  await pg.goto(base + '/privacy'); await pg.click('[data-nostats]'); await pg.goto(base + '/about'); await pg.waitForTimeout(300);
  ok(hits.length === 1, 'statistics can be turned back on');
  ok((await (await pg.goto(base + '/cookies')).text()).includes('tccn-nostats'), 'cookie page lists what is kept in the browser');
}

for (const w of [320, 768, 1440]) {
  await pg.setViewportSize({ width: w, height: 900 });
  for (const u of ['/', '/roots', '/drone-services', '/design-print', '/contact', '/journal/drone-mapping-explained']) {
    await pg.goto(base + u);
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${u} fits at ${w}px`);
  }
}
ok(errs.length === 0, 'no browser errors: ' + errs.join(' | '));
await browser.close(); srv.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
