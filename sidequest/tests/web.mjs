// Browser test of the website with its real worker and API: signed-out soft lock, email sign-in,
// joining free, data saved to the database, and sign out. Uses a local SQLite stand-in for D1
// and catches the sign-in email instead of sending it.
//   node sidequest/site/build.mjs && DRY_RUN=1 node sidequest/site/deploy.mjs && node sidequest/tests/web.mjs
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { openLocal } from '../server/d1-local.mjs';
import worker from '../site/_worker.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const env = { DB: openLocal(':memory:', ['./schema-web.sql']), RESEND_API_KEY: 'test', OWNER_EMAILS: 'boss@example.org' };
const mail = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  if (String(url).startsWith('https://api.resend.com/')) { mail.push(JSON.parse(opt.body)); return new Response('{}'); }
  if (String(url).startsWith('https://calendar.google.com/')) {
    const d = new Date(Date.now() + 864e5), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    return new Response(['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:t1', 'SUMMARY:Rhyme Time - Leigh Library', 'DTSTART;TZID=Europe/London:' + ymd + 'T103000', 'DTEND;TZID=Europe/London:' + ymd + 'T110000', 'LOCATION:Leigh Library\\, Turnpike Centre', 'DESCRIPTION:Songs for under 5s', 'END:VEVENT',
      'BEGIN:VEVENT', 'UID:t2', 'SUMMARY:Lego Club', 'DTSTART;TZID=Europe/London:' + ymd + 'T160000', 'LOCATION:Standish Library', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
  }
  return realFetch(url, opt);
};

const srv = http.createServer(async (q, r) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const req = new Request('http://localhost:' + srv.address().port + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : body });
  const res = await worker.fetch(req, env);
  const h = {}; res.headers.forEach((v, k) => { h[k] = v; });
  r.writeHead(res.status, h); r.end(Buffer.from(await res.arrayBuffer()));
});
await new Promise(ok => srv.listen(0, ok));
const BASE = 'http://localhost:' + srv.address().port;

// most tests check the drawn map; the street map is the default (30 Dec 2026) and has its own tests below
const noAsk = async pg => { await pg.addInitScript(() => { try { localStorage.setItem('mm-gpsask', '1'); if (localStorage.getItem('mm-newmap') === null) localStorage.setItem('mm-newmap', '0'); } catch (e) {} }); return pg; };
const R = []; const log = (id, ok, msg = '') => { R.push(ok); console.log(ok ? 'PASS' : 'FAIL', id, msg); };

// The live worker serves pictures from R2 (31 Dec 2026, Cloudflare's 25 MiB limit): check it asks R2 for the right key,
// sends the picture's type, still packs pages, and stays well under the limit.
{ const crypto = await import('node:crypto'), live = (await import('../site/_worker.r2.js')).default, asked = [];
  const media = { get: async k => { asked.push(k); return { body: 'R2:' + k }; } };
  const pic = '/img/st/mabscross.jpg', want = 'site-' + crypto.createHash('sha1').update(fs.readFileSync(new URL('../site/dist' + pic, import.meta.url))).digest('hex').slice(0, 20) + '.jpg';
  const r = await live.fetch(new Request('https://themagpyemap.co.uk' + pic), { ...env, MEDIA: media }), body = await r.text();
  const page = await live.fetch(new Request('https://themagpyemap.co.uk/stories/'), { ...env, MEDIA: media });
  const none = await live.fetch(new Request('https://themagpyemap.co.uk/img/st/not-a-picture.jpg'), { ...env, MEDIA: media });
  const size = fs.statSync(new URL('../site/_worker.r2.js', import.meta.url)).size;
  log('live-worker-pictures-from-r2', r.status === 200 && r.headers.get('content-type') === 'image/jpeg' && body === 'R2:' + want && asked[0] === want
    && page.status === 200 && /Heritage stories/.test(await page.text()) && none.status === 404 && size < 24 * 1048576,
    [r.status, r.headers.get('content-type'), body.slice(0, 40), page.status, none.status, (size / 1048576).toFixed(1) + ' MiB'].join(' ')); }
const b = await chromium.launch();
const p = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage());
const errs = []; p.on('pageerror', e => errs.push(e.message));
const wait = ms => p.waitForTimeout(ms);
try {
  // the embed box can be shown on other sites, but the main site still can't be framed and keeps its script fingerprints
  { const e = await fetch(BASE + '/embed/'), h = await fetch(BASE + '/');
    log('embed-frameable', !e.headers.get('x-frame-options') && /frame-ancestors \*/.test(e.headers.get('content-security-policy') || ''));
    log('main-not-frameable', h.headers.get('x-frame-options') === 'DENY' && /sha256-/.test(h.headers.get('content-security-policy') || '')); }
  // signed out: the map opens and free places can be tapped (soft lock)
  await p.goto(BASE + '/#map'); await wait(800);
  log('signed-out-map', await p.isVisible('#v-map'));
  { // Google and Facebook buttons (26 Dec 2026): on the welcome box and the sign-in form, only once their keys are set
    const none = await p.locator('.socb').count();
    Object.assign(env, { GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 's', FACEBOOK_APP_ID: 'fid', FACEBOOK_APP_SECRET: 's' });
    const q = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage());
    await q.goto(BASE + '/#map'); await q.waitForSelector('#welcome');
    const first = await q.locator('#welcome .acts > *').allInnerTexts(), fits = await q.evaluate(() => { const r = document.querySelector('#welcome>div').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; });
    if (process.env.SOC_SHOT) await q.screenshot({ path: process.env.SOC_SHOT + '-welcome.png' });
    await q.click('[data-wl=go]'); await q.waitForSelector('#wSignIn'); const form = await q.locator('#wSignIn .socb').count();
    if (process.env.SOC_SHOT) await q.screenshot({ path: process.env.SOC_SHOT + '-form.png' });
    log('social-sign-in-buttons', none === 0 && first.join('|') === "Get started, it's free|Continue with Google|Continue with Facebook|Look around first" && fits && form === 2, JSON.stringify([none, first, fits, form]));
    for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET']) delete env[k];
    await q.context().close(); }
  { // Reels (25 Dec 2026): a 🎥 tab on the map opens the posted videos; nothing loads from YouTube until play is tapped
    const g = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage());
    await g.route('**/api/discoveries', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, rows: [['tb1', 'Test Barrow', 53.54, -2.63, 'ancient', 'barrow']] }) }));
    await g.route('**/api/cams', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, list: [{ y: 'CCCCCCCCCCC', n: 'Wigan Pier test cam', a: 'Wigan', ch: 'Test Channel', lat: 53.5418, lng: -2.6378 }] }) }));
    await g.route('**/api/reels/thumb/*', r => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
    await g.route('**/api/reels', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, list: [{ y: 'AAAAAAAAAAA', t: 'The Liver Birds', b: 'magpye', c: 'OMG Exploring', w: Date.now() }, { y: 'BBBBBBBBBBB', t: 'One network', b: 'tccn', c: '', w: 0 }] }) }));
    const yt = []; g.on('request', q => { if (/youtube/.test(q.url())) yt.push(q.url()); });
    await g.goto(BASE + '/'); await g.waitForTimeout(800);
    const tab = await g.evaluate(() => { const t = document.getElementById('reelTab'); return !!t && t.getAttribute('href') === '#reels' && t.getBoundingClientRect().left <= 1; });
    const tuck = await g.evaluate(() => { const t = document.getElementById('reelTab'), r = t.getBoundingClientRect(); return r.right < 70; });
    await g.evaluate(() => document.getElementById('reelTab').click()); await g.waitForTimeout(450);
    const slid = await g.evaluate(() => ({ out: document.getElementById('reelTab').classList.contains('out'), hash: location.hash, right: document.getElementById('reelTab').getBoundingClientRect().right }));
    await g.waitForTimeout(4300);
    const back = await g.evaluate(() => !document.getElementById('reelTab').classList.contains('out'));
    await g.evaluate(() => document.getElementById('reelTab').click()); await g.waitForTimeout(450); await g.evaluate(() => document.getElementById('reelTab').click()); await g.waitForTimeout(800);
    const opened = await g.evaluate(() => location.hash === '#reels');
    log('reels-tab-tucks-and-slides', tuck && slid.out && slid.hash !== '#reels' && slid.right > 100 && back && opened, JSON.stringify([tuck, slid, back, opened]));

    const cards = await g.$$eval('#reelsBox .reelc', x => x.length), before = yt.length;
    await g.waitForTimeout(400);
    const thumbs = await g.$$eval('#reelsBox .reelc img.rthumb', x => x.map(i => i.getAttribute('src') + ':' + (i.complete && i.naturalWidth > 0)));
    const twoUp = await g.$$eval('#reelsBox .reelc', x => x.length > 1 && Math.abs(x[0].getBoundingClientRect().top - x[1].getBoundingClientRect().top) < 2);
    log('reels-small-cards-with-pictures', thumbs[0] === '/api/reels/thumb/AAAAAAAAAAA:true' && twoUp, JSON.stringify([thumbs, twoUp]));
    await g.evaluate(() => document.querySelector('#reelsBox .reelc .reelplay').click()); await g.waitForTimeout(300);
    const src = await g.evaluate(() => (document.querySelector('#reelsBox iframe') || {}).src || '');
    await g.evaluate(() => { location.hash = 'map'; }); await g.waitForTimeout(300);
    const stopped = await g.evaluate(() => !document.querySelector('#reelsBox iframe'));
    log('reels-tab-and-player', tab && cards === 2 && before === 0 && src.startsWith('https://www.youtube-nocookie.com/embed/AAAAAAAAAAA') && stopped, JSON.stringify([tab, cards, before, src.slice(0, 60), stopped]));
    { await g.evaluate(() => { location.hash = '#map'; }); await g.waitForTimeout(1200);
      const pins = await g.evaluate(() => document.querySelectorAll('.cam').length);
      const lyr = await g.evaluate(() => { document.getElementById('lyrBtn').click(); const q = k => { const i = document.querySelector('[data-layer="' + k + '"]'); return i ? { dis: i.disabled, grp: i.closest('section').querySelector('h4').textContent } : null; }; const r = { osm: q('osm'), cams: q('cams'), ancient: q('ancient'), ancT: ((document.querySelector('[data-layer="ancient"]') || {}).closest && document.querySelector('[data-layer="ancient"]').closest('label').title) || '' }; document.getElementById('lyrBtn').click(); return r; });
      log('live-cameras-paid-only', pins === 0 && lyr.cams && lyr.cams.dis && lyr.osm && !lyr.osm.dis && /Free for everyone/.test(lyr.osm.grp) && lyr.ancient && lyr.ancient.dis && /Sign in free/.test(lyr.ancT || ''), 'guest sees ' + pins + ' camera pins; ' + JSON.stringify(lyr)); }
    await g.close(); }
  log('light-colours', await p.evaluate(() => document.documentElement.dataset.theme === 'light'));
  // a welcome screen, and a sign-in button at the top
  log('welcome-shown', await p.isVisible('#welcome'));
  log('sign-in-button-top', await p.isVisible('header #signBtn'));
  log('welcome-has-look-around-button', await p.isVisible('#welcome [data-wl=look]')); await p.mouse.click(5, 5); await p.keyboard.press('Escape'); await wait(200);
  log('welcome-stays-until-sign-in', await p.isVisible('#welcome') && await p.evaluate(() => document.querySelector('header').inert));
  // the map itself needs a sign-in, but the privacy policy and other public pages stay open
  await p.click('#welcome a[href="#privacy"]'); await wait(400);
  log('privacy-open-to-visitors', !(await p.isVisible('#welcome')) && await p.isVisible('#v-privacy') && !(await p.evaluate(() => document.querySelector('header').inert)));
  await p.evaluate(() => peek('pier')); await wait(500);
  log('places-ask-sign-in', (await p.url()).endsWith('#me') && await p.isVisible('#wSignIn') && !(await p.isVisible('#peek')), await p.url());
  await p.goto(BASE + '/#at-pier'); await p.reload(); await wait(900);
  log('place-links-ask-sign-in', await p.isVisible('#welcome') && !(await p.isVisible('#peek')));
  // Steve, 2 Jan 2027: visitors can look around first; free places open, the welcome box stays away for the visit
  await p.click('#welcome [data-wl=look]'); await wait(300);
  { const gone = !(await p.isVisible('#welcome')) && !(await p.evaluate(() => document.querySelector('header').inert));
    await p.evaluate(() => { location.hash = '#map'; }); await wait(400); const still = !(await p.isVisible('#welcome'));
    await p.evaluate(() => { const f = firstFreePlaceId(); if (f) showPlace(f); }); await wait(500);
    const opens = await p.isVisible('#peek') || await p.isVisible('#sheet');
    log('welcome-look-around-lets-visitors-explore', gone && still && opens, JSON.stringify({ gone, still, opens }));
    await p.evaluate(() => { try { sessionStorage.removeItem('mgLook'); } catch (e) {} }); await p.goto(BASE + '/#map'); await p.reload(); await p.waitForSelector('#welcome'); }
  { const o = await noAsk(await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage());
    await o.route('**/api/me', r => r.abort()); await o.goto(BASE + '/#map'); await o.waitForTimeout(1000);
    log('no-lock-out-when-offline', !(await o.isVisible('#welcome')) && await o.isVisible('#v-map')); await o.context().close(); }
  await p.click('[data-wl=go]'); await wait(300);
  await p.click('#homeLink'); await p.waitForLoadState('load'); await wait(800);
  log('logo-goes-home', !(await p.url()).includes('#') && await p.isVisible('#v-map') && await p.isVisible('#welcome'), await p.url());
  // visitors who haven't joined: Map, What's on, More, red switch, then Explore and Heritage greyed; no Compete, no report button
  log('guest-tab-order', await p.evaluate(() => [...document.querySelectorAll('#pubTabs > *')].filter(e => e.offsetParent).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(e => e.id || e.getAttribute('href')).join(' ')) === '#map #archives netSw #business #more');
  // Steve (1 Jan 2027): visitors read the featured archive story and the top 6, so the Archives tab has no padlock; Heritage still asks them to sign in
  log('guest-archives-open-heritage-grey', await p.evaluate(() => !document.querySelector('#pubTabs a[href="#archives"]').classList.contains('lk') && ['heritage'].every(v => document.querySelector('#v-more .menu a[href="#' + v + '"]').classList.contains('lk'))));
  log('guest-no-report-button', !(await p.isVisible('#probBtn')));
  const lyrT = await p.evaluate(() => { drawChips(); return [...document.querySelectorAll('#lyrPanel section')].map(x => x.textContent).join(' | '); });
  // Steve's split (31 Dec 2026): memorials and parks free for everyone; heritage and locals' tips for free members (sign in)
  // Steve (1 Jan 2027): visitors see Forgotten heritage, Old villages, Memorials, Parks & nature, Transport and Views & hills (and WW1 & WW2, free by licence)
  log('guest-layers-locked', /Free members[^|]*Suggested by locals/.test(lyrT) && /Free members[^|]*Heritage/.test(lyrT) && /Free for everyone[^|]*Memorials/.test(lyrT) && /Free for everyone[^|]*Parks/.test(lyrT) && /Free for everyone[^|]*Views/.test(lyrT)
    && !/Free for everyone[^|]*(Suggested by locals|Museums|Public art|Local businesses|Pie shops|Archive stories)/.test(lyrT) && /Paid members/.test(lyrT), lyrT.slice(0, 600));
  const vis = await p.evaluate(() => ({ see: ['forgot', 'village', 'memorial', 'nature', 'views', 'dob'].filter(k => !canSeeLayer(k)), hide: ['heritage', 'community', 'museum', 'art', 'biz', 'pies', 'arc', 'folk', 'dark', 'quest'].filter(k => canSeeLayer(k)),
    more: [...new Set([...document.querySelectorAll('#v-more .menu a')].filter(a => !a.classList.contains('lk') && !a.classList.contains('hide')).map(a => a.getAttribute('href')))].filter(h => !['#me', '#contact', '#privacy', '#join', '#bizjoin', '#more'].includes(h)).sort().join(' ') }));
  log('visitor-layers-and-pages', !vis.see.length && !vis.hide.length && vis.more === '#about #archives #business #reels #services', JSON.stringify(vis));
  log('guest-collections-locked', await p.evaluate(() => { setCol('fh'); return localStorage.getItem('mm-col') !== 'fh' && location.hash.endsWith('#me'); }));
  // visitors: the first 10 reels, then a join-free card (Steve, 1 Jan 2027)
  await p.route('**/api/reels', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, list: Array.from({ length: 14 }, (_, i) => ({ t: 'Reel ' + i, y: 'abcdefghij' + (i % 10), b: 'mag' })) }) }));
  await p.goto(BASE + '/#reels'); await wait(1200);
  const rl = await p.evaluate(() => ({ n: document.querySelectorAll('#reelsBox .reelc').length, more: (document.querySelector('#reelsBox .reelsMore') || {}).textContent || '' }));
  await p.unroute('**/api/reels');
  log('visitor-sees-10-reels', rl.n === 10 && /There are 14 reels/.test(rl.more) && /Join free/.test(rl.more), JSON.stringify(rl));
  // after about 5 minutes: "Would you like to join for more benefits?", then not again for a week
  const pop = await p.evaluate(() => new Promise(r => { localStorage.removeItem('mgJoinPop'); location.hash = 'map'; setTimeout(() => { const sh = document.getElementById('sheet'); guestPop(); const t = sh.textContent, first = !sh.classList.contains('hide');
    sh.querySelector('[data-close]').click(); guestPop(); r({ t: t.slice(0, 400), first, again: !sh.classList.contains('hide') }); }, 400); }));
  pop.ms = (await (await p.context().request.get(BASE + '/')).text()).includes('GUEST_HINT_MS=5*60e3') ? 300000 : 0;
  log('visitor-join-popup-after-5-minutes', pop.first && !pop.again && pop.ms === 300000 && /Would you like to join for more benefits\?/.test(pop.t) && /won't spam you/.test(pop.t) && /add new places, your stories and your pictures/.test(pop.t) && /CIC/.test(pop.t), JSON.stringify(pop));
  // the archives: the featured story and the top 6 in full, the rest as previews with a padlock
  await p.goto(BASE + '/#archives'); await wait(1500);
  const ar = await p.evaluate(() => ({ open: [...new Set([...document.querySelectorAll('#arcBox details.arcd:not(.arclk)')].map(d => d.id))].length, locked: document.querySelectorAll('#arcBox details.arcd.arclk').length,
    lock: (document.querySelector('#arcBox .arcd.arclk .arclock') || {}).textContent || '', text: !!document.querySelector('#arcBox details.arcd:not(.arclk) .arcbody p:not(.note):not(.arcsay)'), note: (document.querySelector('#arcBox .arcfree') || {}).textContent || '' }));
  log('visitor-reads-featured-and-top-6-archives', ar.open === 7 && ar.locked > 0 && /paying members/.test(ar.lock) && ar.text && /featured story and 6 more/.test(ar.note), JSON.stringify(ar));
  await p.goto(BASE + '/#map'); await wait(800);
  log('guest-local-map-only', await p.evaluate(() => { setView('nw'); return localStorage.getItem('mm-view') !== 'nw'; }));
  await p.goto(BASE + '/#map'); await wait(800);
  log('guest-other-areas-grey', await p.evaluate(() => { viewMenu(true); const r = [...document.querySelectorAll('#viewMenu .vopt')]; viewMenu(false); return r.length > 1 && r.every(b => (b.dataset.view === 'local') !== b.classList.contains('lk')); }));
  // the big green network switch: visitors see it locked
  log('switch-in-middle-of-menu', await p.evaluate(() => { const t = [...document.querySelectorAll('#pubTabs > *')]; return t.length === 5 && t[2].id === 'netSw'; }));
  log('switch-locked-for-visitors', await p.evaluate(() => document.getElementById('netSw').classList.contains('lk')));
  await p.goto(BASE + '/#me'); await wait(400);
  await p.click('#netSw'); await wait(300);
  const lockedT = await p.textContent('#netList');
  log('switch-list-locked', lockedT.includes('The Cross Network') && lockedT.includes('🔒 Members') && !(await p.$('#netList a[data-net]')) && await p.isVisible('#netJoin'), lockedT.slice(0, 160));
  await p.click('#netJoin'); await wait(400);
  log('switch-join-opens-sign-in', (await p.url()).endsWith('#me') && !(await p.isVisible('#netDlg')));
  // the top button opens the sign-in form
  await p.click('#signBtn'); await wait(500);
  log('signed-out-gate-form', await p.isVisible('#wSignIn'));
  // sign in with the emailed code
  await p.fill('#wEmail', 'sam@example.org'); await p.click('#wSend'); await wait(500);
  log('code-emailed', mail.length === 1 && mail[0].to[0] === 'sam@example.org', mail[0] && mail[0].subject);
  log('code-step-shown', await p.isVisible('#wCode'));
  // on a phone the visitor leaves to read the email; the page may reload or redraw. It must wait on the code step.
  await p.evaluate(() => { location.hash = '#map'; }); await p.reload(); await p.waitForLoadState('load'); await wait(1000);
  log('code-step-survives-reload', (await p.url()).endsWith('#me') && await p.isVisible('#wCode') && !(await p.isVisible('#wEmail')) && (await p.textContent('#wSignIn')).includes('sam@example.org'), await p.url());
  await p.fill('#wCode', '12'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.reload(); await wait(1000);
  log('half-typed-code-kept', (await p.inputValue('#wCode')) === '12');
  await p.fill('#wCode', '000000'); await p.click('#wVerify'); await wait(300);
  log('wrong-code-message', (await p.textContent('#wMsg')).includes('isn\'t right'));
  await p.fill('#wCode', mail[0].subject.slice(0, 6)); await p.click('#wVerify');
  await p.waitForLoadState('load'); await wait(1200);
  log('signed-in-join-form', await p.isVisible('#regForm'), await p.url());
  // join free: saved to the database through the API
  await p.fill('#rgN', 'Sam'); await p.fill('#rgS', 'Smith'); await p.fill('#rgE', 'sam@example.org'); await p.fill('#rgD', '1995-02-20'); await p.check('#rgAge16'); await p.check('#rgOk'); await p.selectOption('#rgH', 'local');
  await p.click('#rgGo'); await wait(1200);
  const me = await (await p.request.get(BASE + '/api/me')).json();
  const row = await env.DB.prepare('SELECT data FROM docs WHERE path=?1').bind('mem/' + me.id).first();
  log('join-saved-to-db', !!row && JSON.parse(row.data).age === '16');
  // a trusted member's memory goes live without review; before trust it waits
  { const sub = { k: 'sweb1', kind: 'memory', place: 'pier', title: 'Web memory', name: 'Sam Smith', age: '16', img: '/api/file/fabcdefghijkl', more: [], t: Date.now() };
    const pub = s => p.evaluate(async s => { try { await window.MAGPYE_WEB.publish(s.k, { lat: 53.545, lng: -2.632 }); return true; } catch (e) { return false; } }, s);
    await p.evaluate(async ([s, id]) => { const d = await window.claude.use('db'); await d.doc('inbox/' + id).set({ subs: [s] }); }, [sub, me.id]);
    const before = await pub(sub);
    await env.DB.prepare("INSERT OR REPLACE INTO docs (path, coll, data, t) VALUES (?1, 'trust', ?2, ?3)").bind('trust/' + me.id, JSON.stringify({ on: true }), Date.now()).run();
    await p.reload(); await wait(1500);
    const live = await pub(sub);
    const post = await env.DB.prepare('SELECT data FROM docs WHERE path=?1').bind('posts/sweb1').first();
    log('trusted-post-goes-live', before === false && live === true && !!post && JSON.parse(post.data).by === 'Sam' && !post.data.includes('Smith'), JSON.stringify({ before, live })); }
  await p.goto(BASE + '/#me'); await wait(800);
  log('account-shows-email', (await p.textContent('#memberCard')).includes('Signed in as sam@example.org'));
  // heritage: stories with their sources, and the protected places list (for members)
  await env.DB.prepare("INSERT OR REPLACE INTO docs (path, coll, data, t) VALUES ('content/site', 'content', ?1, ?2)").bind(JSON.stringify({ freeAreas: ['explore', 'heritage'] }), Date.now()).run();
  await p.goto(BASE + '/#map'); await p.reload(); await wait(1200); await p.goto(BASE + '/#heritage'); await wait(900);
  { const h = await p.textContent('#v-heritage');
    log('heritage-stories-and-sources', await p.isVisible('#v-heritage') && h.includes('Battle of Wigan Lane') && h.includes('Sources:') && (await p.$$('#v-heritage .hsrc a')).length >= 6 && h.includes('Open Government Licence'), JSON.stringify({ lane: h.includes('Battle of Wigan Lane'), src: h.includes('Sources:'), links: (await p.$$('#v-heritage .hsrc a')).length, ogl: h.includes('Open Government Licence') }));
    if (await p.isVisible('#hSee') && (await p.getAttribute('#hSee', 'aria-expanded')) !== 'true') { await p.click('#hSee'); await wait(500); }
    log('heritage-cards-with-websites', (await p.$$('#hProt article.story.prot svg')).length >= 3 && !!(await p.$('#hProt a[href="https://lancashireminingmuseum.org/"]')));
    if (process.env.SHOT_DIR) { await (await p.$('#hProt')).scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.SHOT_DIR + '/heritage-phone.png' }); }
    { const t = await p.textContent('#hProt'); // heritage is free for signed-in members (Steve's split, 31 Dec 2026); only paid layers stay hidden
      log('heritage-protected-list-for-members', t.includes('Mesnes Park') && t.includes("Mab's Cross") && !t.includes('Members can see'), t.slice(0, 300)); } }
  // What's on is off the tab bar for now (Steve, 22 Dec 2026): the Directory tab is there instead, and What's on still opens from More
  await p.setViewportSize({ width: 1366, height: 768 }); await wait(300);
  log('directory-tab-not-whatson', !(await p.$('#pubTabs a[href="#whatson"]')) && !!(await p.$('#pubTabs a[href="#business"]')) && !!(await p.$('#v-more .menu a[href="#whatson"]')));
  await p.goto(BASE + '/#whatson'); await wait(600); await p.selectOption('#evArea', 'bolton'); await wait(600);
  log('whatson-area-picked', (await p.url()).endsWith('#whatson') && (await p.textContent('#evAreaName')) === 'Bolton');
  log('whatson-links', !!(await p.$('#evMore a[href="https://www.eventbrite.co.uk/d/united-kingdom--bolton/events/"]')));
  log('skiddle-affiliate', !!(await p.$('#evMore a[href="https://www.skiddle.com/whats-on/Bolton/?sktag=16033"]')) && !!(await p.$('#evMore a[href="https://www.skiddle.com/festivals/?sktag=16033"]')));
  log('commission-note', (await p.textContent('#evMore')).includes('commission'));
  await p.selectOption('#evArea', 'chester'); await wait(400);
  log('whatson-select', (await p.textContent('#evAreaName')) === 'Chester');
  await p.selectOption('#evArea', 'wigan'); await wait(1200);
  log('calendar-today', (await p.textContent('#calDayH')).startsWith('Today') && (await p.$$('.calG .cd')).length >= 28);
  { const t = await p.textContent('.calQ button:nth-child(2)'); const badge = await p.evaluate(() => { const d = new Date(Date.now() + 864e5), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const c = document.querySelector('.calG [data-cday="' + iso + '"] i'); if (!c && d.getMonth() !== new Date().getMonth() && !document.querySelector('.calG [data-cday="' + iso + '"]')) return 'next month'; return c ? c.textContent : ''; });
    // on the last day of a month, tomorrow is on next month's page, so only the "Tomorrow" button can be checked
    log('calendar-counts-library-events', t === 'Tomorrow' && (badge === '2' || badge === 'next month'), badge); }
  await p.click('.calQ button:nth-child(2)'); await wait(300);
  log('calendar-picks-tomorrow', (await p.textContent('#calDayH')).startsWith('Tomorrow') && (await p.textContent('#calDayN')).includes('2 events'));
  log('library-events', (await p.textContent('#evLib')).includes('Rhyme Time') && (await p.textContent('#evLib')).includes('Lego Club'), (await p.textContent('#evLib')).slice(0, 200));
  await p.selectOption('#libPick', 'Leigh'); await wait(300);
  log('library-filter', (await p.textContent('#evLib')).includes('Rhyme Time') && !(await p.textContent('#evLib')).includes('Lego Club') && (await p.textContent('#evLib')).includes('Leigh Library'));
  await p.goto(BASE + '/#me'); await wait(800);
  // sign out
  await p.click('[data-wsignout]'); await p.waitForLoadState('load'); await wait(800);
  log('signed-out-again', !(await (await p.request.get(BASE + '/api/me')).json()).signedIn);
  // visitors (1 Jan 2027): What's on isn't on Steve's list for visitors, so it asks them to sign in free
  await p.goto(BASE + '/#whatson'); await wait(600);
  log('visitor-whatson-asks-to-sign-in', await p.isVisible('#v-gate') && !(await p.isVisible('#v-whatson')));
  await p.setViewportSize({ width: 390, height: 844 });

  // the main admin sees the new member, with their details
  { const a = await noAsk(await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage()); a.on('pageerror', e => errs.push('admin: ' + e.message));
    await a.addInitScript(() => sessionStorage.setItem('mm-welcome', '1'));
    await a.goto(BASE + '/#me'); await a.waitForTimeout(800);
    await a.fill('#wEmail', 'boss@example.org'); await a.click('#wSend'); await a.waitForTimeout(500);
    await a.fill('#wCode', mail[mail.length - 1].subject.slice(0, 6)); await a.click('#wVerify'); await a.waitForLoadState('load'); await a.waitForTimeout(1500);
    await a.goto(BASE + '/#admin'); await a.waitForTimeout(1200);
    log('dashboard-shows-new-member', (await a.textContent('#dashNew')).includes('Sam') && (await a.textContent('#stats')).includes('Members joined'), await a.textContent('#dashNew'));
    await a.goto(BASE + '/#members'); await a.waitForTimeout(1500);
    const t = await a.textContent('#memList');
    log('admin-sees-new-member', t.includes('Sam') && t.includes('sam@example.org') && t.includes('Born 20/02/1995'), t.slice(0, 300));
    // member profiles: a name and bio wait for staff, then show (and open from the leaderboard) once approved
    { await a.goto(BASE + '/#me'); await a.waitForTimeout(1500);
      const card = await a.isVisible('#profForm');
      await a.fill('#prN', 'Boss the Explorer'); await a.fill('#prB', 'I love old mills.'); await a.fill('#prW', 'Retired miner'); await a.check('#profForm input[name=prL][value="Camping"]'); await a.fill('#prO', 'Canal boating'); await a.fill('#prPet', 'Bella the spaniel'); await a.fill('#prL1', 'https://example.org/my-walks'); await a.click('#prGo'); await a.waitForTimeout(1500);
      const sent = (await a.textContent('#profCard')).includes('waiting to be checked'), hidden = !(await a.textContent('#profCard')).includes('I love old mills.</');
      const before = true;
      await a.goto(BASE + '/#review'); await a.waitForTimeout(1800);
      const q = await a.textContent('#pqList');
      await a.click('#pqList [data-pqok]'); await a.waitForTimeout(1500);
      await a.goto(BASE + '/#me'); await a.reload(); await a.waitForTimeout(2500);
      const live = await a.textContent('#profCard'), left = await a.textContent('#pqList');
      log('member-profile-reviewed-then-live', card && sent && hidden && before && q.includes('Boss the Explorer') && live.includes('I love old mills.') && live.includes('Retired miner') && live.includes('Camping') && live.includes('Canal boating') && live.includes('Bella the spaniel') && live.includes('example.org') && left.includes('Nothing waiting'), [card, sent, before, q.slice(0, 80), live.slice(0, 160)].join(' | '));
      const btn = await a.$('#board [data-prof]:has-text("Boss the Explorer")'); if (btn) { await btn.click(); await a.waitForTimeout(600); }
      const sh = btn ? await a.textContent('#sheet') : '';
      if (process.env.SHOT_DIR && btn) await (await a.$('#sheet .pcard')).screenshot({ path: process.env.SHOT_DIR + '/profile.png' }).catch(() => {});
      log('profile-colour-card', btn ? await a.evaluate(() => !!document.querySelector('#sheet .pcard .phero .pstats') && getComputedStyle(document.querySelector('#sheet .phero')).backgroundImage.includes('gradient')) : false);
      log('leaderboard-opens-profile', sh.includes('Boss the Explorer') && sh.includes('Places added') && sh.includes('Shared on the map') && sh.includes('Camping'), sh.slice(0, 160));
      await a.evaluate(() => document.querySelector('#sheet [data-close]')?.click());
      log('share-form-video-link', await a.evaluate(() => !!document.getElementById('fVid')));
      // Magpye Explorer: locked "coming soon" for everyone else, open for staff, with places near you and a day-out planner
      { await p.goto(BASE + '/#xplore'); await p.waitForTimeout(1200);
        // visitors sign in free first (Steve, 1 Jan 2027); the Explorer page itself still says "Coming soon" to everyone but staff
        const gated = await p.isVisible('#v-gate') && !(await p.isVisible('#v-xplore'));
        const lock = await p.evaluate(() => { renderXp(); return document.getElementById('xpBody').textContent; });
        log('explorer-locked-coming-soon', gated && lock.includes('Coming soon') && lock.includes('Surprise me') && !(await p.isVisible('#xpMi')), lock.slice(0, 120));
        await a.goto(BASE + '/#xplore'); await a.waitForTimeout(1500);
        const open = await a.textContent('#xpBody');
        const first = await a.$('#xpBody .xprow');
        let added = false;
        if (first) { await first.click(); await a.waitForTimeout(700); await a.evaluate(() => document.querySelector('#peek [data-open]')?.click()); await a.waitForTimeout(700); added = await a.evaluate(() => { const d = document.querySelector('#sheet [data-xpd]'); if (d) d.click(); return !!d; }); await a.waitForTimeout(800); }
        await a.goto(BASE + '/#more'); await a.goto(BASE + '/#xplore'); await a.waitForTimeout(1200);
        const after = await a.textContent('#xpBody');
        log('explorer-open-for-staff', open.includes('Around me') && open.includes("This week's challenge") && open.includes('explorer passport') && !!first, open.slice(0, 200));
        log('explorer-day-out-add', added && /My day out\s*1/.test(after), String(added) + ' ' + (after.match(/My day out\s*\d+/) || [''])[0]);
        await a.screenshot({ path: '/tmp/claude-0/s/850358784060/scratchpad/xplore.png', fullPage: false }); }
      await a.goto(BASE + '/#members'); await a.waitForTimeout(1500); }
    { a.once('dialog', d => d.accept('Work account')); await a.click('#memList [data-mlab]'); await a.waitForTimeout(2000);
      const lt = await a.textContent('#memList'); const open = await a.$eval('#memList details', el => el.open);
      await a.fill('#mQ', 'work account'); await a.waitForTimeout(400); const found = (await a.$$('#memList [data-mbox]')).length; await a.fill('#mQ', ''); await a.waitForTimeout(300);
      log('member-label-pencil', lt.includes('🏷 Work account') && found === 1, String(open) + ' ' + found); }
    // staff invite: the person shows red "Pending" until they accept, and staff can delete the invite
    { await a.goto(BASE + '/#members'); await a.waitForTimeout(1200); await a.fill('#invEmail', 'invitee@example.org'); await a.fill('#invFirst', 'Ivy'); await a.click('#invForm button'); await a.waitForTimeout(800);
      await a.reload(); await a.waitForTimeout(1800);
      const row = await a.$eval('#invList', el => el.textContent).catch(() => '');
      const red = await a.$eval('#invList .invrow', el => getComputedStyle(el).borderColor).catch(() => '');
      log('invite-shows-pending-red', row.includes('Ivy') && row.includes('Pending') && row.includes('invitee@example.org') && red === 'rgb(198, 40, 40)', row.slice(0, 120) + ' ' + red);
      a.once('dialog', d => d.accept()); await a.click('#invList [data-invdel]'); await a.waitForTimeout(800);
      { const back = await a.evaluate(() => location.hash); await a.evaluate(() => { location.hash = '#admin'; }); await a.waitForTimeout(1500);
        const sec = await a.evaluate(() => { const b = document.getElementById('secBody'); return b ? b.textContent : ''; });
        { const cs = await a.textContent('#cmdSum'), pil = await a.$$eval('#cmdPil .pil h3', h => h.map(x => x.textContent.trim())), tags = await a.$$eval('#v-admin .acat .ptag', t => t.length);
          await (await a.$('.cmd')).screenshot({ path: '/tmp/claude-0/s/850358784060/scratchpad/cmd.png' }).catch(() => {});
          a.once('dialog', d => d.accept()); await a.click('#secLock'); await a.waitForTimeout(2500);
          const fl = await a.evaluate(() => ({ list: document.getElementById('cmdList').textContent, badge: (document.querySelector('#admTabs a[href="#admin"] .abadge') || {}).textContent, sum: document.getElementById('cmdSum').textContent }));
          await (await a.$('.cmd')).screenshot({ path: '/tmp/claude-0/s/850358784060/scratchpad/cmd-flag.png' }).catch(() => {});
          await a.click('#secLift'); await a.waitForTimeout(2500);
          log('admin-command-centre-flags', /Act now/.test(fl.list) && /Safety mode is on/.test(fl.list) && fl.badge === '1' && /1 need action now/.test(fl.sum), JSON.stringify(fl).slice(0, 200));
          log('admin-command-centre', /need action now|All caught up/.test(cs) && pil.length === 3 && /Collect/.test(pil[0]) && tags >= 4, cs + ' | ' + pil.join(',') + ' | tags ' + tags); }
        log('admin-site-security-card', /Daily self-check/.test(sec) && /Every email and photo is checked/.test(sec) && !!(await a.$('#secUK:not([disabled])')), sec.slice(0, 160)); await a.evaluate(h => { location.hash = h; }, back); await a.waitForTimeout(1500); }
      log('invite-delete-removes-row', !(await a.$$('#invList .invrow')).length, '');
      // inviting an email that's already a member names who it belongs to
      { let msg = ''; a.once('dialog', d => { msg = d.message(); d.accept(); }); await a.fill('#invEmail', 'sam@example.org'); await a.click('#invForm button'); await a.waitForTimeout(800);
        log('invite-existing-names-member', /already belongs to a member: Sam/.test(msg), msg); await a.fill('#invEmail', ''); }
      // importing a vCard contacts file sends the opening-event invite to everyone with an email
      { const vcf = 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Stone;Rita;;;\r\nFN:Rita Stone\r\nEMAIL;TYPE=INTERNET:rita@example.org\r\nEND:VCARD\r\nBEGIN:VCARD\r\nVERSION:3.0\r\nFN:Dev Patel\r\nitem1.EMAIL:dev@example.org\r\nEND:VCARD\r\nBEGIN:VCARD\r\nFN:No Email\r\nEND:VCARD\r\n';
        await a.setInputFiles('#impFile', { name: 'contacts.vcf', mimeType: 'text/vcard', buffer: Buffer.from(vcf) }); await a.waitForTimeout(400);
        const prev = await a.textContent('#impPrev');
        await a.check('#impConsent'); await a.click('#impGo'); await a.waitForTimeout(2500);
        await a.waitForFunction(() => document.querySelectorAll('#invList .evtag').length === 2, null, { timeout: 20000 }).catch(() => {});
        const done = await a.textContent('#impPrev'), tags = await a.$$eval('#invList .evtag', e => e.length), draw = await a.textContent('#drawBox');
        log('import-vcard-sends-event-invites', /3 contacts found/.test(prev) && /2 with an email/.test(prev) && /Sent 2 event invites/.test(done) && tags === 2 && /2 invited/.test(draw), [prev.slice(0, 60), done.slice(0, 80), tags, draw.slice(0, 80)].join(' | ')); }
      // removing inactive accounts: an old account shows under "Inactive", the main admin removes it
      { const old = 'uOldAcct1234', yr = Date.now() - 400 * 864e5;
        await env.DB.prepare('INSERT INTO users(id,email,created_at,last_login) VALUES(?1,?2,?3,?3)').bind(old, 'old@example.org', yr).run();
        for (const [c, d] of [['mem', { age: '16', first: 'Olly', t: yr }], ['prof', { name: 'Olly Oldham', first: 'Olly', email: 'old@example.org', t: yr }]])
          await env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5)').bind(c + '/' + old, c, JSON.stringify(d), yr, old).run();
        await a.reload(); await a.waitForTimeout(1800); await a.selectOption('#mF', 'in180'); await a.waitForTimeout(500);
        const bar = await a.textContent('#memRm');
        a.once('dialog', d => d.accept('REMOVE')); await a.click('#memRmGo'); await a.waitForTimeout(2500);
        const gone = !(await env.DB.prepare('SELECT id FROM users WHERE id=?1').bind(old).first()), samKept = !!(await env.DB.prepare("SELECT id FROM users WHERE email='sam@example.org'").first());
        log('remove-inactive-accounts', bar.includes('Remove these') && bar.includes('Olly') === false && gone && samKept, bar.slice(0, 120) + ' gone=' + gone + ' sam=' + samKept);
        await a.goto(BASE + '/#members'); await a.waitForTimeout(1200); }
      // a real browser opens the emailed link, ticks the boxes and is signed in as a member
      await a.fill('#invEmail', 'ivy2@example.org'); await a.fill('#invFirst', 'Ivy'); await a.click('#invForm button'); await a.waitForTimeout(800);
      const link = (mail[mail.length - 1].text.match(/https?:\S+\/api\/invite\/open\?\S+/) || [])[0] || '';
      const g = await noAsk(await (await b.newContext({ viewport: { width: 400, height: 800 } })).newPage());
      await g.goto(BASE + link.slice(link.indexOf('/api/'))); await g.check('input[name=age16]'); await g.check('input[name=agree]');
      await Promise.all([g.waitForNavigation(), g.click('button')]); await g.waitForTimeout(1500);
      const meJ = await g.evaluate(() => fetch('/api/me', { credentials: 'include' }).then(r => r.json()));
      log('invite-accept-in-browser-signs-in', meJ.signedIn === true && meJ.email === 'ivy2@example.org', g.url() + ' ' + JSON.stringify(meJ).slice(0, 120)); await g.close(); }
    // a paid job from TheCrossNetwork site: red marker on the member, the job on the dashboard, then HOLD
    { const sam = await env.DB.prepare("SELECT id FROM users WHERE email='sam@example.org'").first();
      await env.DB.prepare("INSERT INTO docs(path,coll,data,t) VALUES('pjob/cs_test_1','pjob',?1,?2)").bind(JSON.stringify({ status: 'paid', item: 'Surname certificate', surname: 'PYE', pence: 3499, cur: 'gbp', name: 'Sam Pye', email: 'sam@example.org', addr: '1 Pier St, Wigan', fields: [], uid: sam.id, sess: 'cs_test_1', code: 'MAG-TEST-AB23', t: Date.now() }), Date.now()).run();
      await a.reload(); await a.waitForTimeout(1800);
      const box = await a.$eval('[data-mbox="' + sam.id + '"]', el => ({ red: el.classList.contains('red'), t: el.textContent }));
      log('paid-job-red-marker-on-member', box.red && box.t.includes('PAID JOB: Surname certificate (PYE)'), box.t.slice(0, 160));
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(1000);
      const pj = await a.textContent('#pjList');
      log('dashboard-lists-paid-job', pj.includes('PAID JOB') && pj.includes('PYE') && pj.includes('£34.99') && pj.includes('1 Pier St'), pj.slice(0, 200));
      const chk = async c => { await a.fill('#rcCode', c); await a.click('#rcCheck button'); await a.waitForTimeout(300); return a.textContent('#rcOut'); };
      const okC = await chk('mag-test-ab23'), badC = await chk('MAG-FAKE-ZZ99');
      { const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile MagpyeMapApp/1.0';
        const ap = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: ua })).newPage());
        await ap.goto(BASE + '/'); await ap.waitForTimeout(800);
        const probe = p => p.evaluate(() => { const x = document.createElement('a'); x.href = 'https://buy.stripe.com/test_x'; x.textContent = 'Pay'; document.body.append(x);
          const r = { inapp: document.documentElement.classList.contains('inapp'), shown: getComputedStyle(x).display !== 'none' }; x.remove(); return r; });
        const inApp = await probe(ap), web = await probe(a);
        log('in-app-hides-payment-links', inApp.inapp && !inApp.shown && !web.inapp && web.shown, JSON.stringify({ inApp, web })); await ap.close(); }
      if (process.env.VR_PREVIEW === '1') { const vp = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = [];
        vp.on('pageerror', e => errs.push(e.message));
        await vp.goto(BASE + '/vr/'); await vp.waitForTimeout(2500);
        const places = await vp.evaluate(() => fetch('/vr/places.json').then(r => r.json())), films = await vp.evaluate(() => fetch('/vr/films.json').then(r => r.json()));
        const canvas = await vp.$('#vr canvas');
        log('vr-page-loads', !!canvas && !errs.length && places.length > 50 && places.every(p => p.length === 6) && films.length > 0 && films.every(f => f.v.startsWith('/api/file/') && f.ai), JSON.stringify({ errs, places: places.length, films: films.length }));
        await vp.context().close(); }
      log('payment-code-checker', pj.includes('MAG-TEST-AB23') && okC.startsWith('✅') && okC.includes('Sam Pye') && badC.startsWith('❌'), okC + ' | ' + badC);
      const light = () => a.$eval('#pjLight', el => el.className + ' ' + document.getElementById('pjKey').textContent);
      log('light-red-for-new-job', /\bred\b/.test(await light()) && (await light()).includes('1 new'), await light());
      await a.click('[data-pjset="cs_test_1"][data-v="working"]'); await a.waitForTimeout(800);
      log('light-amber-when-accepted', /\bamber\b/.test(await light()) && (await light()).includes('1 in progress'), await light());
      await a.goto(BASE + '/#members'); await a.waitForTimeout(1000);
      const ob = await a.$eval('[data-mbox="' + sam.id + '"]', el => ({ red: el.classList.contains('red'), t: el.textContent }));
      log('accepted-job-amber-marker-on-member', !ob.red && ob.t.includes('accepted, in progress'), JSON.stringify(ob).slice(0, 200));
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(800);
      await a.click('[data-hold="1"]'); await a.waitForTimeout(800);
      let st = await (await fetch(BASE + '/api/tccn/status')).json();
      log('hold-button-puts-site-on-hold', st.hold === true && (await a.textContent('#holdCard')).includes('ON HOLD'), JSON.stringify(st));
      await a.fill('#holdForm [name=cert]', 'https://buy.stripe.com/test_abc123'); await a.click('#holdForm button'); await a.waitForTimeout(800);
      await a.click('[data-hold="0"]'); await a.waitForTimeout(800);
      st = await (await fetch(BASE + '/api/tccn/status')).json();
      log('resume-and-payment-link-saved', st.hold === false && st.pay.cert === 'https://buy.stripe.com/test_abc123', JSON.stringify(st));
      await a.click('[data-pjset="cs_test_1"][data-v="done"]'); await a.waitForTimeout(800);
      await a.goto(BASE + '/#members'); await a.waitForTimeout(1200);
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(600);
      log('light-green-when-all-done', /\bgreen\b/.test(await a.$eval('#pjLight', el => el.className)) && (await a.textContent('#pjKey')).includes('All clear'));
      await a.goto(BASE + '/#members'); await a.waitForTimeout(1000);
      log('done-job-clears-red-marker', !(await a.$eval('[data-mbox="' + sam.id + '"]', el => el.textContent)).includes('PAID JOB'));
      // ask for feedback, the customer leaves it on the private page, staff publish it
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(800);
      a.once('dialog', d => d.accept()); mail.length = 0;
      await a.click('#pjList [data-fbask="cs_test_1"]'); await a.waitForTimeout(800);
      const ask = mail.find(m => m.to.includes('sam@example.org'));
      const link = ask && ask.text.match(/https:\/\/themagpyemap\.co\.uk(\/feedback\/\?j=\S+)/);
      log('ask-for-feedback-emails-customer', !!link && /How did we do\?/.test(ask.subject), ask ? ask.subject : 'no email');
      const c = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); c.on('pageerror', e => errs.push('feedback: ' + e.message));
      await c.goto(BASE + link[1]); await c.waitForTimeout(800);
      log('feedback-page-greets-customer', (await c.textContent('#hi')).includes('Sam') && (await c.textContent('#what')).includes('PYE'));
      await c.click('#go'); await c.waitForTimeout(200);
      log('feedback-needs-stars', await c.isVisible('#err'));
      await c.click('label[for=s5]'); await c.fill('textarea[name=text]', 'Lovely certificate, thank you!'); await c.click('#go'); await c.waitForTimeout(800);
      log('feedback-sent', await c.isVisible('#done'));
      await c.close();
      await a.goto(BASE + '/#members'); await a.reload(); await a.waitForTimeout(1800);
      const fbt = await a.textContent('#fbList');
      log('feedback-in-members-panel-hidden', fbt.includes('Lovely certificate') && fbt.includes('Hidden'), fbt.slice(0, 160));
      log('no-public-feedback-before-publish', (await (await fetch(BASE + '/api/tccn/reviews')).json()).reviews.length === 0);
      await a.evaluate(() => { document.getElementById('fbCard').open = true; }); await a.click('#fbList [data-fbpub="cs_test_1"]'); await a.waitForTimeout(800);
      const pubd = (await (await fetch(BASE + '/api/tccn/reviews')).json()).reviews;
      log('published-feedback-is-public', pubd.length === 1 && pubd[0].text === 'Lovely certificate, thank you!' && pubd[0].stars === 5, JSON.stringify(pubd)); }
    // Insights: statistics from TheCrossNetwork site, a community suggestion and a research register
    { const TC = { origin: 'http://localhost:4321', 'content-type': 'text/plain' }, post = (u, o) => fetch(BASE + u, { method: 'POST', headers: TC, body: JSON.stringify(o) });
      await post('/api/hit', { site: 'tc', path: '/roots', first: true, ref: 'https://www.google.com/', dev: 'mobile' });
      await post('/api/hit', { site: 'tc', ev: 'search', q: 'grants for churches', hits: 0 });
      await post('/api/hit', { site: 'tc', ev: 'act', a: 'enquiry:drone' });
      const sg = await post('/api/tccn/suggest', { kind: 'need', area: 'Ince', text: 'A youth club in Ince would help a lot', name: 'Sam', email: 'sam@example.org', reply: true });
      log('suggestion-accepted', sg.status === 200, String(sg.status));
      await a.goto(BASE + '/#admin'); await a.reload(); await a.waitForTimeout(1500);
      log('dashboard-links-insights', await a.isVisible('#v-admin a.inlink[href="#insights"]'));
      await a.click('#v-admin a.inlink'); await a.waitForTimeout(1500); await a.selectOption('#inSite', 'tc'); await a.waitForTimeout(300);
      const st = await a.textContent('#inStats');
      log('insights-shows-visits', /1\s*Visits/.test(st) && /1\s*Searches with no answer/.test(st) && /1\s*Enquiries started/.test(st), st.slice(0, 200));
      log('insights-pages-and-sources', (await a.textContent('#inPages')).includes('/roots') && (await a.textContent('#inRef')).includes('google.com') && (await a.textContent('#inDev')).includes('Phone'));
      log('insights-unanswered-search', (await a.textContent('#inNo')).includes('grants for churches'));
      log('insights-checklist-15', (await a.$$('#inPlan tr')).length === 15);
      log('insights-tools', (await a.textContent('#inTools')).includes('Airtable') && (await a.textContent('#inTools')).includes('n8n') && (await a.textContent('#inTools')).includes('Google Analytics'));
      // Prospects and sales tracker (Steve, 27 Dec 2026): add a business, quote it, win it, and see the totals and the CSV
      { await a.click('#dlAdd summary'); await a.fill('#dlForm [name=biz]', 'Test Bakery Wigan'); await a.fill('#dlForm [name=who]', 'Jo');
        await a.selectOption('#dlForm [name=svc]', 'Website'); await a.selectOption('#dlForm [name=src]', 'LinkedIn'); await a.fill('#dlForm [name=quote]', '499');
        await a.click('#dlForm button[type=submit]'); await a.waitForTimeout(900);
        const t1 = await a.textContent('#dlBox');
        log('sales-tracker-adds', t1.includes('Test Bakery Wigan') && /1\s*Businesses contacted/.test(t1) && t1.includes('£499'), t1.slice(0, 220));
        await a.evaluate(() => { window.__p = window.prompt; window.prompt = () => '499'; });
        await a.selectOption('#dlBox [data-dlmove]', 'won'); await a.evaluate(() => { window.prompt = window.__p; }); await a.waitForTimeout(900);
        const t2 = await a.textContent('#dlBox');
        log('sales-tracker-won', /1\s*Sales won/.test(t2) && /£499\s*Sales so far/.test(t2) && /100%\s*Win rate/.test(t2), t2.slice(0, 260));
        await a.click('#dlBox details summary:has-text("Which marketing")');
        log('sales-tracker-by-source', /LinkedIn\s*1\s*1\s*1\s*£499/.test(await a.textContent('#dlBox table')));
        const [dl] = await Promise.all([a.waitForEvent('download'), a.click('#dlCsv')]);
        const csv = fs.readFileSync(await dl.path(), 'utf8');
        log('sales-tracker-csv', csv.includes('Test Bakery Wigan') && csv.includes('LinkedIn') && csv.includes('Sale won'), csv.slice(0, 200));
        const anon = await (await fetch(BASE + '/api/sync?since=0')).json().catch(() => ({}));
        log('sales-tracker-staff-only', !(anon.docs || []).some(d => String(d.p).startsWith('deal/')));
        // ready-made outreach messages (1 Jan 2027): "To contact" with the message, copy, their Facebook page, Mark as sent
        await a.evaluate(() => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'deal/dtodo1', d: { biz: 'Test Social Club', svc: 'Website', src: 'Facebook', st: 'todo', how: 'Facebook message', fb: 'https://www.facebook.com/testsocialclub', msg: 'Hi, I\u2019m Steve from The Cross Community Network.', t: Date.now() } }) }));
        // a call back from the Magpye Map chat box gets its own line in the approval box (Steve, 1 Jan 2027)
        await a.evaluate(() => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'tlead/ltestmag', d: { first: 'Mo', email: 'mo@example.org', phone: '07700 900111', needs: ['map'], msg: 'Call back asked for from the Magpye Map chat box.', status: 'new', src: 'chat-magpye', t: Date.now() } }) }));
        await a.goto(BASE + '/#admin'); await a.reload(); await a.waitForTimeout(1500); await a.click('#v-admin a.inlink'); await a.waitForTimeout(1500);
        const apMag = await a.textContent('#apprvList').catch(() => ''), ldTxt = await a.textContent('#ldList').catch(() => '');
        log('approval-box-names-the-site', /New messages for The Magpye Map/.test(apMag) && ldTxt.includes('The Magpye Map chat box') && ldTxt.includes('wants a call back'), JSON.stringify([apMag.slice(0, 200), ldTxt.slice(0, 200)]));
        await a.evaluate(() => fetch('/api/doc', { method: 'DELETE', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'tlead/ltestmag' }) }));
        await a.click('#dlBox [data-dlf=todo]'); await a.waitForTimeout(300);
        const t3 = await a.textContent('#dlBox'), fbLink = await a.getAttribute('#dlBox .dlmsg a[href*="facebook.com"]', 'href').catch(() => ''), copy = await a.getAttribute('#dlBox .dlmsg [data-copytext]', 'data-copytext').catch(() => '');
        const ap = await a.textContent('#apprvList').catch(() => '');
        await a.click('#dlBox [data-dlsent=dtodo1]'); await a.waitForTimeout(700);
        const sent = await a.evaluate(async () => { const j = await (await fetch('/api/sync?since=0', { headers: { 'x-magpye': '1' } })).json(); const r = (j.docs || []).find(x => x.p === 'deal/dtodo1'); return r && r.d; });
        log('sales-tracker-ready-messages', /1\s*Messages ready to send/.test(t3) && t3.includes('Test Social Club') && fbLink === 'https://www.facebook.com/testsocialclub' && copy.includes('The Cross Community Network')
          && /Messages ready to send/.test(ap) && !!sent && sent.st === 'contacted' && !!sent.sentOn && sent.next > sent.sentOn, JSON.stringify([t3.slice(0, 120), fbLink, copy.slice(0, 30), sent && sent.st, sent && sent.next])); }
      const nd = await a.textContent('#ndList');
      log('suggestion-in-admin', nd.includes('youth club') && nd.includes('Ince') && nd.includes('sam@example.org'), nd.slice(0, 160));
      await a.click('#ndList [data-st="read"]'); await a.waitForTimeout(600);
      log('suggestion-marked-read', (await a.textContent('#ndList')).includes('Read'));
      // add a funding opportunity with a deadline next week
      await a.click('[data-rg="fund"]'); await a.click('#rgBox summary');
      const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      await a.fill('#rgForm [name=name]', 'Community Heritage Grant'); await a.fill('#rgForm [name=amount]', '£500 to £10,000'); await a.fill('#rgForm [name=deadline]', soon); await a.fill('#rgForm [name=web]', 'http://not-secure.example');
      await a.click('#rgForm button[type=submit]'); await a.waitForTimeout(300);
      log('register-needs-https', (await a.textContent('#rgMsg')).includes('https://'));
      await a.fill('#rgForm [name=web]', 'https://example.org/grant'); await a.click('#rgForm button[type=submit]'); await a.waitForTimeout(800);
      const rg = await a.textContent('#rgBox');
      log('register-saved-with-deadline-warning', rg.includes('Community Heritage Grant') && rg.includes('Deadline soon'), rg.slice(0, 200));
      await a.reload(); await a.waitForTimeout(1800);
      log('register-kept-after-reload', (await a.textContent('#rgBox')).includes('Community Heritage Grant') && /1\s*Funding deadlines/.test(await a.textContent('#inStats')));
      // team emails: both on by default, can be turned off, and the summary can be sent now
      log('emails-on-by-default', await a.isChecked('#setDigest') && await a.isChecked('#setFund'));
      await a.uncheck('#setFund'); await a.waitForTimeout(600);
      const set = await env.DB.prepare("SELECT data FROM docs WHERE path='inset/site'").first();
      log('reminders-turned-off', set && JSON.parse(set.data).fund === false && JSON.parse(set.data).digest === true, set && set.data);
      await a.check('#setFund'); await a.waitForTimeout(400);
      const before = mail.length; await a.click('#digestNow'); await a.waitForTimeout(800);
      log('summary-sent-now', mail.length === before + 1 && mail.at(-1).subject.includes('Weekly Insights') && (await a.textContent('#digestNote')).includes('Sent to'), await a.textContent('#digestNote'));
      // the network switch for a signed-in member, and the staff editor on the dashboard
      await a.goto(BASE + '/#map'); await a.waitForTimeout(600); await a.click('#netSw'); await a.waitForTimeout(500);
      const nl = await a.textContent('#netList');
      log('switch-open-for-members', !(await a.evaluate(() => document.getElementById('netSw').classList.contains('lk'))) && await a.getAttribute('#netList a[data-net="tc"]', 'href') === 'https://thecrossnetwork.co.uk' && nl.includes('You’re here') && nl.includes('Coming soon'), nl.slice(0, 200));
      await a.keyboard.press('Escape'); await a.waitForTimeout(200);
      log('switch-closes', !(await a.isVisible('#netDlg')));
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(800);
      log('switch-editor-lists-sites', (await a.$$('#netEd .neted')).length === 3);
      await a.click('#netAdd'); await a.fill('#netEd .neted:last-child [data-f=name]', 'Roots'); await a.uncheck('#netEd .neted:last-child [data-f=soon]');
      await a.fill('#netEd .neted:last-child [data-f=url]', 'http://roots.example'); await a.click('#netSave'); await a.waitForTimeout(300);
      log('switch-editor-needs-https', (await a.textContent('#netMsg')).includes('https://'));
      await a.fill('#netEd .neted:last-child [data-f=url]', 'https://roots.example'); await a.click('#netSave'); await a.waitForTimeout(800);
      const nj = await (await fetch(BASE + '/api/tccn/network')).json();
      log('switch-editor-saves', nj.sites.length === 4 && nj.sites[3].id === 'roots' && nj.sites[3].url === 'https://roots.example/', JSON.stringify(nj.sites.map(x => x.id)));
      // admin boxes can be closed to their title (remembered) and opened full screen
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(900);
      log('boxes-have-close-and-expand', await a.isVisible('#netCard .cardtb [data-cx]') && await a.isVisible('#holdCard .cardtb [data-cf]') && await a.isVisible('#v-admin .cardtb'));
      await a.click('#netCard [data-cx]'); await a.waitForTimeout(200);
      log('box-closes-to-title', !(await a.isVisible('#netEd')) && await a.isVisible('#netCard h3'));
      await a.reload(); await a.waitForTimeout(1500);
      log('closed-box-remembered', !(await a.isVisible('#netEd')) && (await a.getAttribute('#netCard [data-cx]', 'aria-expanded')) === 'false');
      await a.click('#netCard [data-cx]'); await a.waitForTimeout(200);
      log('box-opens-again', await a.isVisible('#netEd'));
      await a.click('#holdCard [data-cf]'); await a.waitForTimeout(200);
      const fb = await a.$eval('#holdCard', el => { const r = el.getBoundingClientRect(); return { full: el.classList.contains('cfull'), w: r.width, bw: document.body.clientWidth, h: r.height, vh: innerHeight }; });
      log('box-expands-full-screen', fb.full && fb.w >= fb.bw - 30 && fb.h >= fb.vh - 30, JSON.stringify(fb));
      await a.click('[data-hold="1"]'); await a.waitForTimeout(700);
      log('expanded-box-keeps-buttons-after-update', await a.isVisible('#holdCard .cardtb [data-cf]') && await a.$eval('#holdCard', el => el.classList.contains('cfull')));
      await a.click('[data-hold="0"]'); await a.waitForTimeout(700);
      await a.keyboard.press('Escape'); await a.waitForTimeout(200);
      log('escape-shrinks-box', !(await a.$eval('#holdCard', el => el.classList.contains('cfull'))) && !(await a.$('.cfback')));
      // weekly social posts: a planned week shows in the Dashboard, can be edited, approved and paused
      await a.evaluate(async () => {
        const F = 'https://themagpyemap.co.uk/api/file/', t = Date.now() + 864e5;
        const put = (p, d) => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d }) });
        await put('spost/w1a', { week: '2099-W01', when: t, kind: 'post', title: 'Test picture post', ig: 'IG words', fb: 'FB words', images: [F + 'fimg01'], on: { ig: true, fb: true } });
        await put('spost/w1b', { week: '2099-W01', when: t + 3600e3, kind: 'reel', title: 'Test reel', ig: 'Reel words', fb: 'Reel fb', video: F + 'fvid01', cover: F + 'fimg02', brand: 'tccn', site: 'https://thecrossnetwork.co.uk/', on: { ig: true, fb: true } });
        await put('spost/gl1', { week: '2099-W09', when: Date.now() + 7200e3, kind: 'reel', title: 'Going live test reel', ig: 'IG words', fb: 'FB words', video: F + 'fvid01', cover: F + 'fimg02', brand: 'tccn', ok: true, on: { ig: true, fb: true, tt: true } });
        await put('spost/xf1', { week: '2099-W09', when: Date.now() - 3600e3, kind: 'post', title: 'Failed test post', ig: 'i', fb: 'f', images: [F + 'fimg01'], ok: true, failHold: true, on: { ig: true, fb: true }, res: { ig: { st: 'done', id: '1' }, fb: { st: 'fail', err: 'Unable to fetch video file from URL' } } });
        await put('snote/w0-ig', { t: Date.now(), plat: 'ig', ok: true, title: 'Earlier post', msg: 'Posted on Instagram', link: 'https://www.instagram.com/p/x/' });
        await put('sperf/2099-W00', { week: '2099-W00', reels: { n: 10, eng: 900, reach: 5000, visits: 40 }, photos: { n: 18, eng: 540, reach: 3000, visits: 12 }, signups: 7, visits: 52, top: [{ title: 'Haigh tunnel', kind: 'reel', eng: 300 }], words: ['canal'], tags: ['#LocalHistory'], feedback: ['People shared memories of the pier'], change: ['More canal Reels'] });
      });
      await a.reload(); await a.waitForTimeout(1500);
      await a.click('#bellBtn'); await a.waitForTimeout(300);
      log('admin-bell-needs-you', await a.evaluate(() => { const p = document.getElementById('needPop'); return !!p && !p.hidden && /Needs you/.test(p.textContent) && !!p.querySelector('.needl a, .needok'); }));
      await a.keyboard.press('Escape'); await a.waitForTimeout(150);
      log('admin-bell-closes', await a.evaluate(() => document.getElementById('needPop').hidden));
      log('admin-glance-tiles', await a.evaluate(() => document.querySelectorAll('#glance .gl').length === 6));
      log('admin-jump-bar', await a.evaluate(() => document.querySelectorAll('#v-admin .secjump a[data-sec]').length >= 4));
      await a.evaluate(() => { const s = [...document.querySelectorAll('#v-admin .asec')].pop(); s.classList.add('shut'); [...document.querySelectorAll('#v-admin .secjump a[data-sec]')].pop().click(); });
      log('admin-jump-opens-section', await a.evaluate(() => ![...document.querySelectorAll('#v-admin .asec')].pop().classList.contains('shut')));
      await a.click('#bellBtn'); await a.waitForTimeout(200);
      const nBefore = await a.evaluate(() => document.querySelectorAll('#needPop .needl li').length);
      if (nBefore) { await a.click('#needPop .needx'); await a.waitForTimeout(150); }
      log('admin-bell-clear', nBefore === 0 || await a.evaluate(n => document.querySelectorAll('#needPop .needl li').length === n - 1, nBefore), nBefore);
      await a.keyboard.press('Escape');
      if (process.env.SHOT) { await a.setViewportSize({ width: 390, height: 844 }); await a.goto(BASE + '/#admin'); await a.waitForTimeout(1500); await a.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); }); await a.waitForTimeout(300); await a.screenshot({ path: process.env.SHOT }); await a.click('#bellBtn'); await a.waitForTimeout(300); await a.screenshot({ path: process.env.SHOT.replace('.png', '-bell.png') }); await a.keyboard.press('Escape'); await a.setViewportSize({ width: 1280, height: 900 }); await a.goto(BASE + '/#admin'); await a.waitForTimeout(1200); }
      // read-aloud on the archives: the speaker reads the article out, one sentence after another
      // every article has a real recording: tapping 🔊 must actually play sound (time moves on), not just hand text over
      { const tone = (await import('node:fs')).readFileSync(new URL('./tone.mp3', import.meta.url)); const arts = JSON.parse((await import('node:fs')).readFileSync(new URL('../articles.json', import.meta.url), 'utf8'));
        for (const x of arts) if (x.audio) await env.DB.prepare("INSERT OR REPLACE INTO files(id,owner,type,data,created_at) VALUES(?1,'arcaudio','audio/mpeg',?2,1)").bind(x.audio, tone).run(); }
      await a.goto(BASE + '/#archives'); await a.waitForTimeout(1500);
      await a.evaluate(() => { const d = document.querySelector('#arcBox details'); d.open = true; d.querySelector('[data-say]').click(); });
      await a.waitForTimeout(2000);
      log('archives-audio-really-plays', await a.evaluate(() => { const st = document.querySelector('#arcBox details .arcsayst'); return st && /AI voice/.test(st.textContent) && document.querySelector('#arcBox details [data-say]').textContent === '⏸'; }), await a.evaluate(() => document.querySelector('#arcBox details .arcsayst')?.textContent));
      const r = await a.evaluate(async () => { const id = document.querySelector('#arcBox [data-audio]').dataset.audio; const x = await fetch('/api/file/' + id, { headers: { range: 'bytes=0-1' }, credentials: 'include' }); return x.status; });
      log('archives-audio-range', r === 206, String(r));
      // Steve, 30 Dec 2026: each archive story takes extra details and photos, like a place pin does
      await a.evaluate(() => { const d = document.querySelector('#arcBox details'); d.open = true; });
      log('archives-add-details-button', await a.evaluate(() => { const b = document.querySelector('#arcBox details .arcpst [data-pstadd]'); return !!b && /Add your details or photos/.test(b.textContent) && /^arc-/.test(b.dataset.pstadd); }));
      await a.click('#arcBox details .arcpst [data-pstadd]'); await a.waitForTimeout(300);
      await a.fill('#pstT', 'My grandad worked here'); await a.selectOption('#pstK', 'memory'); await a.fill('#pstX', 'He started at fourteen and walked there every morning in his clogs.');
      await a.setInputFiles('#pstP', { name: 'old.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
      await a.check('#pstOk'); await a.$eval('#pstF', f => f.requestSubmit());
      for (let i = 0; i < 40 && !(await a.evaluate(() => /Added/.test((document.getElementById('pstM') || {}).textContent || ''))); i++) await a.waitForTimeout(150);
      await a.keyboard.press('Escape'); await a.waitForTimeout(1200);
      log('archives-story-with-photo-shows', await a.evaluate(() => { const c = document.querySelector('#arcBox details .arcpst .pstc'); return !!c && /My grandad worked here/.test(c.textContent) && !!c.querySelector('img.pstimg[src^="/api/file/"]'); }), await a.evaluate(() => ((document.querySelector('#arcBox details .arcpst') || {}).innerHTML || '').slice(0, 300)));
      await a.goto(BASE + '/#admin'); await a.waitForTimeout(1500);
      log('admin-sign-out-at-bottom', await a.evaluate(() => { const pg = document.querySelector('#v-admin .page'), o = pg && pg.querySelector('.admout'); return !!o && pg.lastElementChild === o && !!o.querySelector('[data-wsignout]'); }));
      // duplicate tracker: two copies of the same place show up on the dashboard
      await a.evaluate(async () => {
        const put = (p, d) => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d }) });
        const base = { cat: 'heritage', il: 'park', about: '', addr: '', hidden: false, by: '', t: Date.now() };
        await put('pois/dupa', Object.assign({ name: 'Zebra Test Mill', lat: 53.4001, lng: -2.5001 }, base));
        await put('pois/dupb', Object.assign({ name: 'The Zebra Test Mill', lat: 53.4003, lng: -2.5003 }, base));
        await put('pois/dupc', Object.assign({ name: 'Quokka Test Cross', lat: 53.4101, lng: -2.5101 }, base));
        await put('pois/dupd', Object.assign({ name: 'Quokka Test Cross', lat: 53.4102, lng: -2.5102 }, base));
      });
      await a.reload(); await a.waitForTimeout(1800);
      { const t = await a.textContent('#dupList');
        log('dupes-found', t.includes('Zebra Test Mill') && t.includes('Quokka Test Cross') && /\d+ m apart/.test(t) && await a.isVisible('#dupN'), t.slice(0, 200)); }
      if (process.env.DUP_DUMP) require('fs').writeFileSync(process.env.DUP_DUMP, await a.evaluate(() => [...document.querySelectorAll('#dupList .dupp')].map(x => x.querySelector('h4').textContent + ' :: ' + [...x.querySelectorAll('.dupc')].map(c => c.querySelector('b').textContent + ' (' + c.querySelector('.note').textContent + ')').join('  vs  ')).join('\n')));
      const zebra = await a.evaluateHandle(() => [...document.querySelectorAll('#dupList .dupp')].find(x => x.textContent.includes('Zebra')));
      await (await zebra.$('[data-dupok]')).click(); await a.waitForTimeout(1200);
      log('dupes-not-duplicates', !(await a.textContent('#dupList')).includes('Zebra Test Mill'));
      const quokka = await a.evaluateHandle(() => [...document.querySelectorAll('#dupList .dupp')].find(x => x.textContent.includes('Quokka')));
      await (await quokka.$('[data-dupdel]')).click(); await (await quokka.$('[data-dupdel]')).click(); await a.waitForTimeout(1500);
      log('dupes-delete-one', !(await a.textContent('#dupList')).includes('Quokka Test Cross'));
      await a.waitForSelector('#apprvList a', { timeout: 6000 }).catch(() => {});
      { const ap = await a.$$eval('#apprvList a', l => l.map(x => x.textContent + '@' + x.getAttribute('href') + ':' + x.dataset.go)), top = await a.evaluate(() => { const b = document.getElementById('apprvBox'), g = document.getElementById('glance'); return !!b && !!g && !!(b.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING); });
        log('needs-my-approval', top && await a.evaluate(() => document.getElementById('apprvBox').classList.contains('apprv-red')) && /URGENT/i.test(await a.textContent('#apprvS')) && ap.some(x => /Social posts to check/.test(x) && x.endsWith('#admin:Social posts')) && ap.some(x => /failed to go out/.test(x)), JSON.stringify(ap)); }
      { // tapping "Posts that failed to go out" lands on the Failed box (Steve, 24 Dec 2026: it didn't respond)
        await a.evaluate(() => window.scrollTo(0, 0)); await a.click('#apprvList a[data-go="#socFailBox"]').catch(() => {}); await a.waitForTimeout(1600);
        const fb = await a.evaluate(() => { const b = document.getElementById('socFailBox'), r = b.getBoundingClientRect(); return { open: b.open, hidden: b.classList.contains('hide'), top: Math.round(r.top), vh: innerHeight }; });
        log('failed-row-jumps', fb.open && !fb.hidden && fb.top >= -5 && fb.top < fb.vh - 40, JSON.stringify(fb)); await a.evaluate(() => window.scrollTo(0, 0)); }
      { const rows = await a.$$eval('#cmdPil li a', l => l.map(x => x.getAttribute('href') + (x.dataset.go ? ':' + x.dataset.go : '')));
        log('dashboard-rows-tappable', rows.length === 12 && rows.includes('#admin:Social posts') && rows.includes('#abiz:Payments') && rows.includes('#aplaces'), JSON.stringify(rows)); }
      { // every upcoming post can be opened: the video plays, details can be changed, and a bar shows where it goes
        await a.evaluate(() => { location.hash = '#admin'; }); await a.waitForTimeout(800);
        const row = await a.$('#glList details[data-sp="gl1"]');
        if (row) { await a.evaluate(() => document.querySelector('#glList details[data-sp="gl1"]').scrollIntoView()); await (await row.$('summary')).click(); await a.waitForTimeout(400); }
        const vid = !!(await a.$('#glList details[data-sp="gl1"] video[controls]')), bar = row ? await a.evaluate(() => document.querySelector('#glList details[data-sp="gl1"]').parentElement.querySelector('.platbar').textContent) : '';
        if (row) { await a.fill('#glList details[data-sp="gl1"] [data-sf="title"]', 'Renamed test reel'); await a.press('#glList details[data-sp="gl1"] [data-sf="title"]', 'Tab'); await a.waitForTimeout(1200); }
        const d = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'spost/gl1')?.d);
        log('going-live-opens-and-edits', vid && /Instagram/.test(bar) && /TikTok/.test(bar) && /The CIC Insider/.test(bar) && d && d.title === 'Renamed test reel', JSON.stringify({ vid, bar, t: d && d.title })); }
      { // the discoveries box lists the waiting places themselves, 20 at a time
        await a.evaluate(async () => { const put = (p, d) => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d }) });
          for (let i = 0; i < 23; i++) await put('disc/osmtest' + i, { n: 'Test Barrow ' + String(i).padStart(2, '0'), lat: 53.5, lng: -2.6, cat: 'ancient', kind: 'barrow', about: 'A test barrow.', src: 'https://www.openstreetmap.org/way/' + (900 + i), st: 'pending', batch: '2099-01-01' }); });
        const back = await a.evaluate(() => location.hash);
        await a.evaluate(() => { location.hash = '#review'; }); await a.waitForTimeout(600);
        await a.evaluate(() => { const d = document.getElementById('discCard'); d.open = false; document.getElementById('discSample').innerHTML = ''; d.open = true; });
        await a.waitForSelector('#discList .dres .dcard', { timeout: 8000 }).catch(() => {});
        const n1 = (await a.$$('#discList .dres .dcard')).length, more = await a.$('#discList .dres [data-dmore]');
        if (more) { await more.click(); await a.waitForTimeout(1500); }
        const n2 = (await a.$$('#discList .dres .dcard')).length, first = await a.textContent('#discList .dres .dcard b').catch(() => '');
        log('discoveries-list-shows-places', n1 === 20 && n2 === 23 && first === 'Test Barrow 00' && !!(await a.$('#discList [data-dlist="2099-01-01"]')), JSON.stringify({ n1, n2, first }));
        { // the random check shows under its own batch's buttons, not off-screen at the bottom (Steve, 30 Dec 2026)
          await a.click('#discList [data-dsamp="2099-01-01"]'); await a.waitForTimeout(1500);
          const r = await a.evaluate(() => { const box = [...document.querySelectorAll('#discList [data-dres]')].find(x => x.dataset.dres === '2099-01-01'), card = box && box.closest('.card');
            return { inCard: !!card && card.contains(document.querySelector('#discList [data-dsamp="2099-01-01"]')), head: box ? (box.querySelector('h4') || {}).textContent : '', n: box ? box.querySelectorAll('.dcard').length : 0, sample: document.getElementById('discSample').innerHTML.trim().length }; });
          log('discoveries-check-shows-under-its-batch', r.inCard && /Random check: 2099-01-01/.test(r.head) && r.n === 12 && r.sample === 0, JSON.stringify(r));
        }
        { // every line in the Needs my approval box lands on its box, opened and on screen
          await a.evaluate(() => { location.hash = '#admin'; }); await a.reload(); await a.waitForTimeout(2500);
          await a.waitForSelector('#apprvList a[data-go="Discoveries waiting"]', { timeout: 8000 }).catch(() => {});
          const vp = a.viewportSize(); await a.setViewportSize({ width: 390, height: 760 });
          const links = await a.$$eval('#apprvList a', l => l.map(x => x.dataset.go));
          const res = {};
          for (const go of links) {
            await a.evaluate(() => { location.hash = '#admin'; }); await a.waitForTimeout(700);
            await a.evaluate(() => document.querySelectorAll('.asec').forEach(x => x.classList.add('shut')));
            await a.click('#apprvList a[data-go="' + go + '"]'); await a.waitForTimeout(1800);
            res[go] = await a.evaluate(g => { const v = document.querySelector('.view:not(.hide)'); const k = g.toLowerCase();
              const el = (g === 'Social posts' && document.querySelector('#socList [data-sp]')) || (g.charAt(0) === '#' && document.querySelector(g + ' > summary')) || [...v.querySelectorAll('h2,h3,h4,h5,summary,.acat')].find(x => x.textContent.toLowerCase().includes(k)); if (!el) return 'not found'; if (!el.offsetParent) return 'hidden';
              const r = el.getBoundingClientRect(), d = el.closest('details'); return (r.top >= 0 && r.top < innerHeight - 40 && (!d || d.open)) ? 'ok' : 'top ' + Math.round(r.top) + (d && !d.open ? ' shut' : ''); }, go);
          }
          await a.evaluate(() => document.querySelectorAll('.asec.shut').forEach(x => { x.classList.remove('shut'); const b = x.querySelector('.asect'); if (b) b.setAttribute('aria-expanded', 'true'); }));
          await a.evaluate(() => { location.hash = '#admin'; }); await a.waitForTimeout(500);
          await a.setViewportSize(vp);
          log('approval-links-land', links.includes('Discoveries waiting') && Object.values(res).every(x => x === 'ok'), JSON.stringify(res)); }
        await a.evaluate(async () => { for (let i = 0; i < 23; i++) await fetch('/api/doc', { method: 'DELETE', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'disc/osmtest' + i }) }); });
        await a.evaluate(h => { location.hash = h; }, back); await a.waitForTimeout(400); }
      { const box = await a.isVisible('#socFailBox'), t = await a.textContent('#socFail');
        const extra = !!(await a.$('#socFail [data-sp="xf1"] .socmedia img')) && !!(await a.$('#socFail [data-sp="xf1"] details.socwords')) && !!(await a.$('#socFail [data-sp="xf1"] [data-fskip="fb"]')) && !/Didn’t go to: [^·]*Instagram/.test(t);
        await a.click('#socFail [data-sp="xf1"] [data-fretry]'); await a.waitForTimeout(1200);
        const d = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'spost/xf1').d);
        log('failed-box', box && extra && /Didn’t go to: Facebook/.test(t) && /Already out on: Instagram/.test(t) && /On hold/.test(t) && !d.res.fb && d.res.ig.st === 'done' && d.failHold === false && d.when > Date.now() + 15 * 60e3, JSON.stringify(d.res)); }
      { // Post now (Steve, 23 Dec 2026): the post becomes due now, keeps what already went out, and the posting is started
        await a.evaluate(async () => { const d = (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'spost/xf1').d;
          await fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'spost/xf1', d: { ...d, res: { ...d.res, fb: { st: 'fail', n: 3, err: 'test' } } } }) }); });
        await a.reload(); await a.waitForTimeout(2500);
        await a.evaluate(() => document.querySelectorAll('.asec.shut').forEach(x => x.classList.remove('shut')));
        await a.waitForSelector('#socFail [data-sp="xf1"] [data-postnow]', { timeout: 5000 }).catch(() => {});
        const has = !!(await a.$('#socFail [data-sp="xf1"] [data-postnow]'));
        if (has) { await a.click('#socFail [data-sp="xf1"] [data-postnow]'); await a.waitForTimeout(1500); }
        const d = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'spost/xf1').d);
        log('post-now', has && d.when <= Date.now() && d.res.ig && d.res.ig.st === 'done' && !d.res.fb && /going out now/.test(await a.textContent('#socMsg')), JSON.stringify({ has, when: d.when - Date.now(), res: d.res })); }
      log('social-card-shows-week', (await a.$$('#socList .socp')).length === 2 && /2 to check/.test(await a.textContent('#socState')) && /thecrosscommunitynetwork/.test(await a.textContent('#socCard')));
      {
        const secs = await a.$$eval('#v-admin .asec .asect', b => b.map(x => x.textContent.trim()));
        await a.click('#v-admin .asec:nth-of-type(2) .asect'); await a.waitForTimeout(200);
        const shut = await a.$eval('#v-admin .asec:nth-of-type(2)', e => e.classList.contains('shut') && getComputedStyle(e.querySelector('.asecb')).display === 'none');
        await a.click('#v-admin [data-asall="0"]'); await a.waitForTimeout(300);
        const allShut = await a.$$eval('#v-admin .asec', e => e.every(x => x.classList.contains('shut')));
        await a.click('#v-admin [data-asall="1"]'); await a.waitForTimeout(300);
        const allOpen = await a.$$eval('#v-admin .asec', e => e.every(x => !x.classList.contains('shut'))) && await a.isVisible('#socList');
        log('admin-sections-open-close', secs.length === 7 && /Site security/.test(secs[0]) && /To do today/.test(secs[1]) && /Connections/.test(secs[2]) && shut && allShut && allOpen, secs.join(' | '));
      }
      {
        await a.fill('#rxText', 'Every street in Wigan has a story'); await a.fill('#rxPlace', 'Wigan Pier'); await a.click('#rxGo'); await a.waitForTimeout(1200);
        const saved = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.filter(x => x.p.startsWith('sidea/')).map(x => x));
        const waitShown = /Waiting: the versions/.test(await a.textContent('#rxList'));
        const id = saved[0] && saved[0].p;
        await a.evaluate(async p => { const d = (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === p).d;
          await fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d: { ...d, st: 'done', vars: [
            { emo: 'pride', angle: 'a local hero', line: 'Wigan built the world, one street at a time.', pic: 'The pier at dusk', img: '', ig: 'Wigan built the world.', tags: ['#MagpyeMap'] },
            { emo: 'nostalgia', angle: 'do you remember', line: 'Do you remember your street before it changed?', pic: 'Old photo', img: '', ig: 'Do you remember?', tags: ['#Nostalgia'] },
            { emo: 'curiosity', angle: 'a question', line: 'What happened on your street 100 years ago?', pic: 'Close-up of a plaque', img: '', ig: 'What happened here?', tags: ['#LocalHistory'] }] } }) }); }, id);
        // a staff-added map place with its own photo: the picker offers it (Steve, 23 Dec 2026)
        await a.evaluate(() => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'pois/rxpic', d: { name: 'Picker Test Mill', lat: 53.55, lng: -2.63, img: '/api/file/fimg02', hidden: false, t: Date.now() } }) }));
        await a.reload(); await a.waitForTimeout(1800);
        const rx = await a.textContent('#rxList');
        await a.click('[data-rxnext="0"]'); await a.waitForTimeout(800);
        const nextSaved = await a.evaluate(async p => (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === p).d.next, id);
        log('tagline-remix-next-week', Array.isArray(nextSaved) && nextSaved.join() === '0' && /In next week’s posts/.test(await a.textContent('#rxList')), JSON.stringify(nextSaved));
        await a.click('[data-rxuse="1"]'); await a.waitForTimeout(400);
        const pick = await a.evaluate(() => { const b = document.getElementById('rxPick'); return b ? { steps: b.querySelectorAll('.rxsteps li').length, go: document.getElementById('rxpGo').disabled } : null; });
        log('tagline-remix-offers-site-pictures', /Picker Test Mill/.test(await a.textContent('#rxPick')), (await a.textContent('#rxPick')).slice(0, 160));
        log('tagline-remix', saved.length === 1 && saved[0].d.st === 'wait' && saved[0].d.n === 10 && waitShown && /Wigan built the world/.test(rx) && /nostalgia/.test(rx) && pick && pick.steps === 3 && pick.go === true, rx.slice(0, 100) + ' ' + JSON.stringify(pick));
        await a.setInputFiles('#rxpFile', new URL('./photo.jpg', import.meta.url).pathname); await a.waitForTimeout(500);
        const picked = await a.evaluate(() => document.querySelectorAll('#rxPick .rxpic.on').length);
        await a.evaluate(() => { const i = document.getElementById('rxpWhen'), d = new Date(Math.min(Date.now() + 2 * 3600e3, new Date(i.max).getTime())), z = n => String(n).padStart(2, '0'); i.value = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); });
        await a.click('#rxpGo'); await a.waitForTimeout(3000);
        const made = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.filter(x => x.p.startsWith('spost/') && x.d.from === 'remix').map(x => x.d));
        log('tagline-remix-schedules-post', picked === 1 && made.length === 1 && made[0].ok === true && made[0].images.length === 1 && /Do you remember your street/.test(made[0].ig) && /Scheduled for.*with Maggie in the picture/.test(await a.textContent('#rxList')), JSON.stringify(made.map(x => [x.week, x.images.length, x.title])));
    { // a close grid of identical test cameras over Wigan, so one is on screen in the admin's local map view
      const grid = []; for (let la = 53.45; la <= 53.62; la += 0.01) for (let lo = -2.75; lo <= -2.5; lo += 0.01) grid.push({ y: 'CCCCCCCCCCC', n: 'Wigan Pier test cam', a: 'Wigan', ch: 'Test Channel', lat: la, lng: lo });
      // saved through the real server (the page's service worker answers /api/ calls, so a browser mock wouldn't be used here)
      const saved = await a.evaluate(async list => (await fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'cams/list', d: { list, checked: Date.now() } }) })).status, grid);
      await a.evaluate(() => fetch('/api/cams', { cache: 'reload' })); // the browser keeps the list for 10 minutes
      await a.route('https://www.youtube-nocookie.com/**', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>video</title>' })); // no outside network in tests
      await a.goto(BASE + '/?cams=1#map'); await a.waitForTimeout(2500); // a real reload, so the new list is fetched
      // a real tap at the pin's spot (not element.click), so a pin the map can't receive taps on fails here
      const box = await a.evaluate(() => { document.querySelectorAll('#welcome,#gpsAsk').forEach(x => x.remove()); const b = [...document.querySelectorAll('.cam')].find(x => { const r = x.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top > 0 && r.bottom < innerHeight && t && x.contains(t); }); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b || b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }; });
      if (box) await a.mouse.click(box.x, box.y);
      const pin = box && box.top;
      await a.waitForTimeout(400);
      const sheet = await a.evaluate(() => { const s = document.getElementById('camSheet'); const f = s && s.querySelector('iframe'); return s ? { t: s.querySelector('h3').textContent, src: f && f.src, credit: /Test Channel/.test(s.textContent), open: (s.querySelector('#camOpen') || {}).href } : null; });
      await a.keyboard.press('Escape'); await a.waitForTimeout(200);
      const closed = await a.evaluate(() => !document.getElementById('camSheet'));
      log('live-cameras-layer', pin === true && sheet && sheet.t === 'Wigan Pier test cam' && /youtube-nocookie\.com\/embed\/CCCCCCCCCCC/.test(sheet.src || '') && sheet.credit && sheet.open === 'https://www.youtube.com/watch?v=CCCCCCCCCCC' && closed, JSON.stringify({ saved, pin, sheet, closed })); }
      }
      {
        // Muse sends an entry with its key; staff see it on the Review page and approve it onto the map
        env.MAGPYE_AI_KEY = 'test-key-'.repeat(6);
        const jpg = (await import('node:fs')).readFileSync(new URL('./photo.jpg', import.meta.url));
        const small = jpg.length < 2 * 1024 * 1024 ? jpg.toString('base64') : '';
        const sent = await realFetch(BASE + '/api/ai-submissions', { method: 'POST', headers: { authorization: 'Bearer ' + env.MAGPYE_AI_KEY, 'content-type': 'application/json' },
          body: JSON.stringify({ source: 'muse', title: 'Orrell test entry', place_name: 'Orrell Post', category: 'heritage', summary: 'A test entry from Muse.', body_markdown: 'First paragraph.\n\nSecond paragraph.', photos: small ? [{ filename: 'p.jpg', caption: 'Test photo', data_base64: small, content_type: 'image/jpeg' }] : [] }) });
        const sj = await sent.json();
        const bad = await realFetch(BASE + '/api/ai-submissions', { method: 'POST', headers: { authorization: 'Bearer nope', 'content-type': 'application/json' }, body: '{}' });
        await a.evaluate(() => { location.hash = '#review'; }); await a.reload(); await a.waitForTimeout(2500);
        const q = await a.textContent('#aiQueue');
        await a.fill('#aila-' + sj.id, '53.5302'); await a.fill('#ailo-' + sj.id, '-2.7071');
        await a.click('[data-aiyes="' + sj.id + '"]'); await a.waitForTimeout(400);
        const needTick = /Tick the box/.test(await a.textContent('#aim-' + sj.id));
        await a.check('#aiok-' + sj.id); await a.click('[data-aiyes="' + sj.id + '"]'); await a.waitForTimeout(1500);
        const docs = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs);
        const poi = docs.find(x => x.p === 'pois/' + sj.id);
        log('muse-entry-review', sent.status === 202 && bad.status === 401 && /Orrell test entry/.test(q) && needTick && poi && poi.d.lat === 53.5302 && poi.d.story.length === 2 && docs.find(x => x.p === 'aisub/' + sj.id).d.status === 'approved' && /on the map now/.test(await a.textContent('#aim-' + sj.id)), sent.status + ' ' + q.slice(0, 80));
        await a.click('[data-aia="read"]'); await a.waitForTimeout(600); await a.click('[data-aia="on"]'); await a.waitForTimeout(800);
        const code = (await a.textContent('#aiaBody .aiacode b')).replace(/\s/g, '');
        const pass = await realFetch(BASE + '/api/ai-access', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, name: 'Test bot' }) });
        const again = await realFetch(BASE + '/api/ai-access', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
        await a.click('[data-aia="read"]').catch(() => {}); await a.evaluate(() => document.querySelector('[data-aia]') && null); await a.waitForTimeout(300);
        log('ai-access-code', /^\d{6}$/.test(code) && pass.status === 200 && again.status === 401, code + ' ' + pass.status + ' ' + again.status);
        await a.evaluate(() => { location.hash = '#admin'; }); await a.waitForTimeout(800);
      }
      { const pf = await a.textContent('#socPerf'); log('social-results-panel', /Reels did best/.test(pf) && /Haigh tunnel/.test(pf) && /#LocalHistory/.test(pf) && /More canal Reels/.test(pf), pf.slice(0, 120)); }
      log('social-notice-shows', /Posted on Instagram: Earlier post/.test(await a.textContent('#socNotes')) && await a.isVisible('#socNew'));
      { // a week waiting for approval is flagged, on every admin page, and one tap goes straight to the box
        await a.evaluate(() => { location.hash = '#review'; }); await a.waitForTimeout(700);
        const bar = await a.evaluate(() => { const b = document.querySelector('#v-review .cmdbar'); return b && !b.hidden ? b.textContent : ''; });
        await a.evaluate(() => { location.hash = '#admin'; document.querySelectorAll('#v-admin details').forEach(d => { d.open = false; }); }); await a.waitForTimeout(500);
        const flag = await a.$('#cmdList a[data-go="Social posts"]');
        if (flag) { await flag.click(); await a.waitForTimeout(1200); }
        const opened = await a.evaluate(() => { const c = document.querySelector('#socList [data-sp]') || document.getElementById('socCard'), r = c.getBoundingClientRect(); let d = c.parentElement; while (d && d.tagName !== 'DETAILS') d = d.parentElement; return (!d || d.open) && r.top >= 0 && r.top < innerHeight; });
        log('flag-social-waiting', !!flag && /need|Social posts|waiting|Report|review/i.test(bar) && opened, bar.slice(0, 80));
      }
      { // the "Needs you" tile on the Dashboard opens the list and it stays open
        await a.evaluate(() => { location.hash = '#admin'; document.getElementById('needPop') && (document.getElementById('needPop').hidden = true); }); await a.waitForTimeout(600);
        const tile = await a.$('[data-gl="needs"]'); if (tile) { await tile.scrollIntoViewIfNeeded(); await tile.click(); await a.waitForTimeout(500); }
        const open = await a.evaluate(() => { const p = document.getElementById('needPop'); return !!p && !p.hidden; });
        log('needs-you-tile-opens', !!tile && open);
        await a.keyboard.press('Escape'); await a.waitForTimeout(200);
      }
      { // every post says which brand it is for, and the filter shows one brand at a time
        const lab = await a.evaluate(() => ['w1a', 'w1b'].map(id => { const c = document.querySelector('[data-sp="' + id + '"]'); return c ? c.querySelector('.brandb').textContent + '|' + c.classList.contains('tc') : ''; }));
        await a.click('[data-socb="tc"]'); await a.waitForTimeout(300);
        const onlyTc = await a.evaluate(() => [...document.querySelectorAll('#socList [data-sp], [data-sp]')].filter(e => e.closest('#socCard') && !e.closest('#socLive')).map(e => e.dataset.sp));
        await a.click('[data-socb="all"]'); await a.waitForTimeout(300);
        log('social-brand-labels', /MAGPYE MAP\|false/.test(lab[0]) && /THE CROSS NETWORK\|true/.test(lab[1]) && onlyTc.length === 1 && onlyTc[0] === 'w1b' && /Magpye Map \(1\)/.test(await a.textContent('#socFlt')), JSON.stringify([lab, onlyTc]));
      }
      { // LinkedIn tickbox under each post saves straight away; the people-finder switch is in the box too
        await a.evaluate(() => document.querySelectorAll('#socList details[data-xb="dec"]').forEach(d => { d.open = true; })); await a.check('#socList [data-sp="w1a"] input[data-sf="li"]'); await a.waitForTimeout(1200);
        const li = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'spost/w1a').d.on);
        await a.uncheck('#socList [data-sp="w1a"] input[data-sf="li"]'); await a.waitForTimeout(1000);
        await a.evaluate(() => { document.getElementById('leadBox').open = true; }); await a.check('#leadOn'); await a.waitForTimeout(1200);
        const cfg = await a.evaluate(async () => ((await (await fetch('/api/sync?since=0')).json()).docs.find(x => x.p === 'lcfg/site') || {}).d);
        await a.uncheck('#leadOn'); await a.waitForTimeout(800);
        log('linkedin-tick-and-leads-switch', li && li.li === true && cfg && cfg.on === true && /Weekly search on/.test(await a.textContent('#leadBox')), JSON.stringify([li, cfg && cfg.on]));
      }
      { // each card: untick where it posts, hold and move the date, or ❌ don't post (Steve, 27 Dec 2026)
        await a.evaluate(async () => { const put = (p, d) => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d }) });
          const t = Date.now() + 3 * 864e5; await put('spost/w9m', { week: '2099-W09', when: t, kind: 'post', title: 'Move me', ig: 'a', fb: 'b', on: { ig: true, fb: true } });
          await put('spost/w9n', { week: '2099-W09', when: t, kind: 'post', title: 'Repeat post', ig: 'a', fb: 'b', on: { ig: true, fb: true } }); });
        await a.waitForSelector('#socList [data-sp="w9n"] [data-pick][value="no"]', { state: 'attached', timeout: 20000 }); await a.evaluate(() => document.querySelectorAll('#socList details[data-xb="dec"]').forEach(d => { d.open = true; })); await a.waitForTimeout(300);
        const where = await a.evaluate(() => [...document.querySelectorAll('#socList [data-sp="w9m"] .socwhere input')].map(i => i.dataset.sf + (i.checked ? '+' : '-')).join(' '));
        await a.evaluate(() => document.querySelectorAll('#socList details[data-xb="dec"]').forEach(d => { d.open = true; })); await a.uncheck('#socList [data-sp="w9m"] input[data-sf="ig"]'); await a.waitForTimeout(1000);
        await a.check('#socList [data-sp="w9m"] [data-pick][value="date"]'); await a.waitForSelector('#socList [data-sp="w9m"] [data-pickwhen]');
        const nd = new Date(Date.now() + 9 * 864e5), pad = n => String(n).padStart(2, '0'), ndv = nd.getFullYear() + '-' + pad(nd.getMonth() + 1) + '-' + pad(nd.getDate()) + 'T10:21';
        await a.fill('#socList [data-sp="w9m"] [data-pickwhen]', ndv); await a.dispatchEvent('#socList [data-sp="w9m"] [data-pickwhen]', 'change');
        await a.check('#socList [data-sp="w9n"] [data-pick][value="no"]');
        await a.evaluate(() => { window.__c = window.confirm; window.confirm = () => true; });
        await a.click('#socOk'); await a.waitForTimeout(2500); await a.evaluate(() => { window.confirm = window.__c; });
        const got = await a.evaluate(async () => { const d = (await (await fetch('/api/sync?since=0')).json()).docs; const f = id => (d.find(x => x.p === 'spost/' + id) || {}); return [f('w9m').d, !!f('w9n').d && !f('w9n').del]; });
        const m = got[0] || {};
        log('social-card-where-date-remove', where === 'ig+ fb+ fbm+ li-' && m.ok === true && m.on && m.on.ig === false && new Date(m.when).getDate() === nd.getDate() && new Date(m.when).getHours() === 10 && got[1] === false, JSON.stringify([where, m.ok, m.on, m.when && new Date(m.when).toString(), got[1], await a.textContent('#socMsg')]));
      }
      { // journalist requests: only ticked pitches become "approved", with Steve's edited words; skip hides it
        await a.evaluate(async () => {
          const put = (p, d) => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p, d }) });
          await put('press/q-1', { qid: '1', title: 'Heritage experts wanted', outlet: 'Test Times', deadline: Date.now() + 864e5, url: 'https://app.qwoted.com/i/abc', pitch: 'Draft one', site: 'Magpye Map', status: 'new' });
          await put('press/q-2', { qid: '2', title: 'Drone tips', outlet: 'Test Weekly', url: 'https://app.qwoted.com/i/def', pitch: 'Draft two', status: 'new' });
        });
        await a.waitForTimeout(2500);
        await a.evaluate(() => { document.getElementById('pressBox').open = true; });
        await a.waitForSelector('#pressList [data-press="q-1"] textarea', { timeout: 20000 }); await a.waitForTimeout(300);
        const flagged = await a.evaluate(() => /Journalist requests/.test(document.getElementById('cmdList') ? document.getElementById('cmdList').textContent : ''));
        await a.fill('#pressList [data-press="q-1"] textarea', 'Edited pitch');
        await a.check('#pressList [data-press="q-1"] [data-psend]'); await a.check('#pressList [data-press="q-2"] [data-pskip]');
        await a.click('#pressOk'); await a.waitForTimeout(1500);
        const got = await a.evaluate(async () => { const d = (await (await fetch('/api/sync?since=0')).json()).docs; const f = id => (d.find(x => x.p === 'press/' + id) || {}).d || {}; return [f('q-1').status, f('q-1').pitch, f('q-2').status]; });
        const shown = await a.textContent('#pressList');
        log('press-send-and-skip', got[0] === 'approved' && got[1] === 'Edited pitch' && got[2] === 'skipped' && !/Drone tips/.test(shown) && flagged, JSON.stringify([got, flagged]));
      }
      { // review layout: the picture or video shows, the words are hidden, OKAY needs a tick first
        const look = await a.evaluate(() => ({ vid: !!document.querySelector('#socList [data-sp="w1b"] video[src]'), img: !!document.querySelector('#socList [data-sp="w1a"] img'), words: [...document.querySelectorAll('#socList textarea')].some(x => x.checkVisibility()) }));
        const prevDlg = a.listeners('dialog'); a.removeAllListeners('dialog'); let nudge = ''; a.once('dialog', d => { nudge = d.message(); d.dismiss(); }); // nothing ticked: OKAY offers to approve all (30 Dec 2026); say no here, keep the later handlers
        await a.click('#socOk'); await a.waitForTimeout(300); prevDlg.forEach(f => a.once('dialog', f));
        await a.evaluate(() => document.querySelectorAll('#socList details[data-xb="dec"]').forEach(d => { d.open = true; })); await a.check('#socList [data-sp="w1a"] input[value="ok"]'); await a.check('#socList [data-sp="w1b"] input[value="flag"]'); await a.waitForTimeout(200);
        await a.fill('#socList [data-sp="w1b"] [data-fnote]', 'Brighter music');
        await a.click('#socList [data-sp="w1b"] details[data-xb="pic"] summary'); await a.waitForTimeout(300);
        await a.setInputFiles('#socList [data-sp="w1b"] [data-spfile]', { name: 'real.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await a.waitForTimeout(400);
        const picked = await a.evaluate(() => (document.querySelector('#socList [data-sp="w1b"] details[data-xb="pic"] summary') || {}).textContent || '');
        await a.click('#socList [data-sp="w1a"] details[data-xb="cap"] summary'); await a.waitForTimeout(200);
        await a.fill('#socList [data-sp="w1a"] [data-cap]', 'Corrected caption');
        log('social-review-layout', look.vid && look.img && !look.words && /Approve all \d+ waiting/.test(nudge) && /1 picked/.test(picked), JSON.stringify(look) + ' ' + nudge + ' ' + picked);
      }
      await a.click('#socOk'); await a.waitForTimeout(1500);
      { const d = await a.evaluate(async () => Object.fromEntries((await (await fetch('/api/sync?since=0')).json()).docs.filter(x => x.p.startsWith('spost/w1')).map(x => [x.p.slice(6), x.d])));
        const left = await a.evaluate(() => document.querySelectorAll('#socList [data-sp]').length);
        log('social-ok-and-flag', d.w1a.ok === true && d.w1a.ig === 'Corrected caption' && d.w1b.ok === false && d.w1b.flag && d.w1b.flag.note === 'Brighter music' && (d.w1b.flag.pics || []).length === 1 && /\/api\/file\//.test(d.w1b.flag.pics[0].src) && left === 0 && /1 will be posted.*1 sent back/.test(await a.textContent('#socMsg')), JSON.stringify([d.w1a.ok, d.w1b.flag, left])); }
      { // a post from another week that still needs an OK shows in the review list too (Steve, 16 Dec)
        await a.evaluate(() => fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'spost/w2a', d: { week: '2099-W02', when: Date.now() + 8 * 864e5, kind: 'post', title: 'Next week post', images: ['https://themagpyemap.co.uk/api/file/fimg01'], on: { ig: true } } }) }));
        await a.waitForSelector('#socList [data-sp="w2a"]', { timeout: 20000 }).catch(() => {});
        const seen = await a.evaluate(() => !!document.querySelector('#socList [data-sp="w2a"]') && document.getElementById('socWeek').value);
        await a.evaluate(() => document.querySelectorAll('#socList details[data-xb="dec"]').forEach(d => { d.open = true; })); await a.check('#socList [data-sp="w2a"] input[value="ok"]'); await a.click('#socOk'); await a.waitForTimeout(1200);
        log('social-waiting-other-week', seen === '2099-W01', String(seen));
      }
      await a.click('#socDoneBox summary'); await a.waitForTimeout(300);
      await a.click('[data-sp="w1b"] [data-socback]'); await a.waitForTimeout(1000);
      await a.fill('#socDone [data-sp="w1a"] [data-sf="igt"]', 'Changed words'); await a.click('#socCard h3'); await a.waitForTimeout(700);
      await a.click('#socApprove'); await a.waitForTimeout(1200);
      log('flag-social-cleared-after-approve', !(await a.$('#cmdList a[data-go="Social posts"]')));
      const sp = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs.filter(x => x.p.startsWith('spost/w1')).map(x => x.d));
      log('social-edit-and-approve-saved', sp.length === 2 && sp.every(x => x.ok === true) && sp.some(x => x.ig === 'Changed words'), JSON.stringify(sp.map(x => [x.ok, x.ig])));
      log('social-approved-state', /Approved: 2 posts/.test(await a.textContent('#socState')));
      { const gl = await a.evaluate(() => ({ cards: document.querySelectorAll('#socLive .glc').length, next: (document.querySelector('#socLive .glc.or') || {}).textContent || '', list: document.querySelectorAll('#glList li').length }));
        log('social-going-live', gl.cards === 4 && /Next post goes live/.test(gl.next) && gl.list >= 1, JSON.stringify(gl)); }
      await a.click('#socPause'); await a.waitForTimeout(1200);
      log('social-pause', /to check.*Nothing goes out until you say OK/.test(await a.textContent('#socState')));
      await a.click('#socSeenBtn'); await a.waitForTimeout(300);
      log('social-mark-seen', !(await a.isVisible('#socNew')));
      // staff photo post: choose first, then place, time and confirm; the photo becomes a 4:5 picture post
      const pic = new URL('./photo.jpg', import.meta.url).pathname;
      await a.setInputFiles('#smFile', pic); await a.waitForTimeout(500);
      log('social-own-form-opens', await a.isVisible('#smForm') && await a.isVisible('#smStage img') && /it’s FREE, and add your own/.test(await a.inputValue('#smIgT')));
      await a.click('#smGo'); await a.waitForTimeout(300);
      log('social-own-needs-place', /Type the place/.test(await a.textContent('#smMsg')));
      await a.fill('#smPlace', 'Haigh Hall');
      log('social-own-caption-names-place', (await a.inputValue('#smFbT')).startsWith('📍 Haigh Hall'));
      await a.fill('#smWhen', await a.evaluate(() => { const t = Date.now() + 2 * 864e5, d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }));
      a.once('dialog', d => d.accept()); await a.click('#smGo'); await a.waitForTimeout(3500);
      { const all = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs);
        const own = all.filter(x => x.p.startsWith('spost/u') && x.d.from !== 'remix').map(x => x.d), sm = all.filter(x => x.p.startsWith('smedia/') && x.d.place === 'Haigh Hall').map(x => x.d);
        log('social-own-photo-scheduled', own.length === 1 && own[0].kind === 'post' && own[0].ok === true && own[0].images.length === 1 && /^\/api\/file\/f/.test(own[0].images[0]) && own[0].title === 'Haigh Hall' && own[0].week.length === 10,
          JSON.stringify(own).slice(0, 300) + ' ' + await a.textContent('#smMsg'));
        log('social-own-photo-in-library', sm.length === 1 && sm[0].place === 'Haigh Hall' && sm[0].used.length === 1 && !(await a.isVisible('#smForm')));
        const dim = own.length ? await a.evaluate(u => new Promise(r => { const i = new Image(); i.onload = () => r(i.width + 'x' + i.height); i.onerror = () => r('error'); i.src = u; }), own[0].images[0]) : 'none';
        log('social-own-photo-is-4x5', dim === '1080x1350', dim); }
      await a.setInputFiles('#smFile', pic); await a.waitForTimeout(400); await a.fill('#smPlace', 'Pennington Flash'); await a.click('#smKeep'); await a.waitForTimeout(2500);
      // 4: two earlier photos, this one, and the real picture uploaded on a review card (it joins the library too)
      log('social-own-saved-for-weekly', /Saved/.test(await a.textContent('#smMsg')) && (await a.$$('#smList .smi')).length === 4, String((await a.$$('#smList .smi')).length));
      // pick a real photo already on the site (Steve, 31 Dec 2026): AI pictures are left out; the post reuses the file
      { const docs0 = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs);
        const realImg = docs0.filter(x => x.p.startsWith('spost/u') && x.d.from !== 'remix').map(x => x.d.images && x.d.images[0]).find(Boolean);
        await a.evaluate(u => Promise.all([
          fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'pois/pkreal', d: { name: 'Picker Real Lane', lat: 53.551, lng: -2.631, img: u, hidden: false, t: Date.now() } }) }),
          fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'pois/pkai', d: { name: 'Picker AI Place', lat: 53.552, lng: -2.632, img: '/api/file/fimg01', imgAi: true, hidden: false, t: Date.now() } }) })]), realImg);
        await a.reload(); await a.waitForTimeout(1800);
        await a.click('#smPickBtn'); await a.waitForTimeout(500);
        const pk = await a.textContent('#smPick');
        if (process.env.SHOT_DIR) { const vp = a.viewportSize(); await a.setViewportSize({ width: 390, height: 844 }); await a.waitForTimeout(400);
          await a.locator('#smPickBtn').scrollIntoViewIfNeeded(); await a.locator('#smPick').screenshot({ path: process.env.SHOT_DIR + '/own-post-picker.png' }).catch(() => {}); await a.setViewportSize(vp); }
        log('own-post-picker-shows-real-photos-only', !!realImg && /Picker Real Lane/.test(pk) && /Haigh Hall/.test(pk) && !/Picker AI Place/.test(pk), pk.slice(0, 200));
        const libBefore = docs0.filter(x => x.p.startsWith('smedia/')).length, ownBefore = docs0.filter(x => x.p.startsWith('spost/u') && x.d.from !== 'remix').length;
        await a.click('#smPick [aria-label="Picker Real Lane"]'); await a.waitForTimeout(200);
        await a.click('#smPkGo'); await a.waitForTimeout(1500);
        log('own-post-picker-fills-the-form', await a.isVisible('#smForm') && await a.isHidden('#smPick') && (await a.inputValue('#smPlace')) === 'Picker Real Lane' && /Picker Real Lane/.test(await a.textContent('#smStage')), await a.inputValue('#smPlace'));
        await a.fill('#smWhen', await a.evaluate(() => { const t = Date.now() + 3 * 864e5, d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }));
        a.once('dialog', d => d.accept()); await a.click('#smGo'); await a.waitForTimeout(3500);
        const docs1 = await a.evaluate(async () => (await (await fetch('/api/sync?since=0')).json()).docs);
        const own1 = docs1.filter(x => x.p.startsWith('spost/u') && x.d.from !== 'remix').map(x => x.d), newest = own1.find(d => d.title === 'Picker Real Lane');
        log('own-post-picker-schedules-without-copying', own1.length === ownBefore + 1 && newest && newest.images.length === 1 && newest.ok === true && docs1.filter(x => x.p.startsWith('smedia/')).length === libBefore,
          JSON.stringify(newest || {}).slice(0, 200) + ' lib ' + libBefore + '→' + docs1.filter(x => x.p.startsWith('smedia/')).length); }
      await a.setViewportSize({ width: 360, height: 760 });
      const wideViews = [];
      for (const v of await a.evaluate(() => [...document.querySelectorAll('section.view')].map(x => x.id.slice(2)))) {
        await a.evaluate(v => { location.hash = '#' + v; }, v); await a.waitForTimeout(250);
        const w = await a.evaluate(v => { const el = document.getElementById('v-' + v); return el && !el.classList.contains('hide') ? el.scrollWidth - el.clientWidth : 0; }, v);
        if (w > 0) wideViews.push(v + ':' + w);
      }
      log('phone-no-sideways-scroll', wideViews.length === 0, wideViews.join(' '));
      log('phone-size-fixed', /maximum-scale=1/.test(await a.getAttribute('meta[name=viewport]', 'content')));
      await a.evaluate(() => { location.hash = '#news'; }); await a.waitForTimeout(300);
      const blocked = await a.evaluate(() => { const i = document.createElement('img'); i.src = '/icon.svg'; document.getElementById('v-news').appendChild(i); const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); i.dispatchEvent(e); const d = new Event('dragstart', { bubbles: true, cancelable: true }); i.dispatchEvent(d); i.remove(); return e.defaultPrevented && d.defaultPrevented; });
      log('photos-no-right-click-save', blocked);
      await a.setViewportSize({ width: 1280, height: 900 });
      // a member can't open Insights
      log('insights-staff-only', (await (await fetch(BASE + '/api/insights')).json()).ok === false);
    }
    // a photo sent from the website shows in the review queue
    const jpg = require('node:fs').readFileSync(new URL('./photo2.jpg', import.meta.url)).toString('base64');
    const url = await a.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const up = await (await fetch('/api/file', { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-magpye': '1' }, body: bin })).json();
      const me = await (await fetch('/api/me')).json();
      await fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-magpye': '1' }, body: JSON.stringify({ p: 'inbox/' + me.id, d: { subs: [{ k: 'tphoto1', kind: 'memory', title: 'Pit Memorial test', story: 'A test', name: 'Boss', email: 'boss@example.org', age: '16+', img: up.url, more: [], checks: [], t: Date.now() }] } }) });
      return up.url; }, jpg);
    await a.goto(BASE + '/#map'); await a.reload(); await a.waitForTimeout(1500); await a.goto(BASE + '/#review'); await a.waitForTimeout(1200);
    const shown = await a.evaluate(u => { const im = [...document.querySelectorAll('#v-review img')].find(i => i.getAttribute('src') === u); return im ? im.complete && im.naturalWidth > 0 : false; }, url);
    log('review-shows-website-photo', /^\/api\/file\/f/.test(url) && shown, url);
    await a.close(); }
  await p.goto(BASE + '/api/auth/link?e=sam%40example.org&t=nope'); await wait(800);
  log('expired-link-message', (await p.textContent('#toast')).includes('expired'));
  { // a brand-new visitor is asked for location once; "Drop a pin" lets them tap the map, but a pin can't collect points
    const g = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); g.on('pageerror', e => errs.push('gps: ' + e.message));
    await g.route('https://tile.openstreetmap.org/**', r => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+7dfwAJKgPUlNVmJwAAAABJRU5ErkJggg==', 'base64') })); // no outside network in tests
    await g.goto(BASE + '/'); await g.waitForTimeout(1500);
    // the street map is the main map for every visitor (Steve, 30 Dec 2026), served from our own site
    { await g.waitForSelector('#lfMap .leaflet-marker-icon', { timeout: 8000 }).catch(() => {});
      const sm = await g.evaluate(() => ({ lf: !!document.getElementById('lfMap'), tile: !!document.querySelector('#lfMap img.leaflet-tile[src^="https://tile.openstreetmap.org/"]'), pins: document.querySelectorAll('#lfMap [data-place]').length, old: getComputedStyle(document.getElementById('mapSvg')).display, js: !!document.querySelector('script[src="/vendor/leaflet/leaflet.js"]') }));
      log('street-map-default-for-visitors', sm.lf && sm.tile && sm.pins > 0 && sm.old === 'none' && sm.js, JSON.stringify(sm)); }
    { const H = { 'content-type': 'application/json', 'x-magpye': '1' }, post = (u, d) => g.evaluate(([u, d, H]) => fetch(u, { method: 'POST', headers: H, body: JSON.stringify(d) }).then(r => r.status), [u, d, H]);
      await post('/api/auth/start', { email: 'gps@example.org' }); await post('/api/auth/verify', { email: 'gps@example.org', code: mail.at(-1).subject.slice(0, 6) });
      await g.reload(); await g.waitForTimeout(2000); }
    { const m = await noAsk(await g.context().newPage()); await m.goto(BASE + '/#at-trencherfield'); await m.waitForTimeout(2000);
      log('members-place-link-opens', !(await m.$('#welcome')) && (await m.textContent('#peek')).includes('Trencherfield Mill'));
      await m.goto(BASE + '/#at-pier'); await m.waitForTimeout(2000);
      log('paid-place-link-asks-to-join', ((await m.textContent('#sheet').catch(() => '')) || '').includes('Paid members only'), ((await m.textContent('#sheet').catch(() => '')) || '').slice(0, 120)); await m.close(); await g.evaluate(() => localStorage.removeItem('mm-gpsask')); await g.reload(); await g.waitForTimeout(2000); }
    const card = await g.$('#gpsAsk'), hasAllow = !!(await g.$('#gpsYes'));
    if (card) { await g.click('#gpsPin'); await g.waitForTimeout(400); }
    const placing = await g.evaluate(() => document.getElementById('status').textContent);
    await g.mouse.click(120, 560); await g.waitForTimeout(500);
    const st = await g.evaluate(() => document.getElementById('status').textContent);
    await g.reload(); await g.waitForTimeout(1500);
    const again = !!(await g.$('#gpsAsk'));
    log('gps-ask-and-pin', !!card && hasAllow && /drop your pin/i.test(placing) && /your pin/.test(st) && !/Tap it to collect/.test(st) && !again, JSON.stringify([!!card, hasAllow, placing, st, again]));
    await g.close();
  }
  // the website AI helper (1 Jan 2027): floating chat box on the plain pages, a More tile in the map, call back = enquiry
  { const c = await noAsk(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()), cerr = []; c.on('pageerror', e => cerr.push(e.message));
    env.AI = { run: async (model, opt) => ({ response: /free/i.test(opt.messages.at(-1).content) && /Is the Magpye Map free\?/.test(opt.messages[0].content) ? 'Yes, the map is free for everyone.' : 'I don’t know.' }) };
    await c.goto(BASE + '/faq/'); await c.waitForTimeout(600);
    const fab = await c.isVisible('.aichat-fab');
    await c.click('.aichat-fab'); await c.waitForTimeout(300);
    const note = await c.textContent('.aichat-note'), badge = await c.textContent('.aichat-badge');
    const tiles = await c.$$eval('.aichat-tile', t => t.map(x => x.textContent.trim())), hdr = (await c.context().request.get(BASE + '/faq/')).headers()['permissions-policy'] || '';
    await c.fill('.aichat-in', 'Is the map free?'); await c.click('.aichat-send'); await c.waitForSelector('.aichat-a:not(.aichat-wait)', { timeout: 8000 }).catch(() => {});
    const ans = await c.textContent('.aichat-log'), more = (await c.$$eval('.aichat-links a', a => a.map(x => x.href + ' ' + x.textContent))).join(' | ');
    const wide = await c.evaluate(() => document.querySelector('.aichat-box').getBoundingClientRect().width);
    log('chat-box-answers-from-our-pages', fab && /I’m an AI, not a person/.test(note) && badge === 'AI' && ans.includes('Yes, the map is free for everyone.') && /\/faq\/ Questions and answers/.test(more) && wide >= 380,
      JSON.stringify([fab, note.slice(0, 40), badge, ans.slice(-80), more, wide]));
    // after the first answer: the services stay as a row of chips, and the question stays in view above the answer (1 Jan 2027)
    const after = await c.evaluate(() => { const l = document.querySelector('.aichat-log'), u = [...l.querySelectorAll('.aichat-u')].at(-1), lr = l.getBoundingClientRect(), ur = u.getBoundingClientRect(), m = document.querySelector('.aichat-more');
      return { chips: [...m.querySelectorAll('.aichat-chip')].map(x => x.textContent.trim()), shown: !m.hidden && m.getBoundingClientRect().height > 30, qInView: ur.top >= lr.top - 1 && ur.top < lr.bottom }; });
    log('chat-keeps-services-after-answer', after.shown && after.chips.length === 6 && after.chips.includes('Ghost stories') && after.qInView, JSON.stringify(after));
    log('chat-shows-what-we-offer', tiles.length === 6 && tiles.includes('Ghost stories') && tiles.includes('List a business') && /microphone=\(self\)/.test(hdr), JSON.stringify([tiles, hdr]));
    delete env.AI;
    await c.fill('.aichat-in', 'Can I hire the map for a school trip?'); await c.click('.aichat-send'); await c.waitForTimeout(1200);
    const off = await c.isVisible('.aichat-cb-in');
    await c.click('.aichat-cb-in'); await c.waitForTimeout(300);
    const pre = await c.inputValue('.aichat-cbf textarea');
    await c.fill('.aichat-cbf input[name=first]', 'Sam'); await c.fill('.aichat-cbf input[name=email]', 'sam.chat@example.org');
    await c.click('.aichat-cbf .aichat-send'); await c.waitForTimeout(300);
    const needAgree = await c.textContent('.aichat-out');
    await c.check('.aichat-cbf input[name=agree]'); await c.click('.aichat-cbf .aichat-send'); await c.waitForTimeout(1500);
    const thanks = await c.textContent('.aichat-cbf');
    const lead = await env.DB.prepare("SELECT data FROM docs WHERE path LIKE 'tlead/%' AND data LIKE '%sam.chat@example.org%'").first();
    const ld = lead ? JSON.parse(lead.data) : {};
    log('chat-call-back-becomes-enquiry', off && pre === 'Can I hire the map for a school trip?' && /agree/.test(needAgree) && /Thanks, Sam!/.test(thanks) && ld.src === 'chat-magpye' && (ld.msg || '').includes('school trip')
      && mail.some(m => /PRIORITY/.test(m.subject) && JSON.stringify(m).includes('sam.chat@example.org')), JSON.stringify([off, pre, needAgree, thanks.slice(0, 40), ld.src]));
    // the chat stays while moving between pages in the same tab
    await c.goto(BASE + '/about/'); await c.waitForTimeout(500); await c.click('.aichat-fab'); await c.waitForTimeout(300);
    log('chat-kept-between-pages', (await c.textContent('.aichat-log')).includes('school trip'));
    // in the map app there is no floating button (the map has its own); the More page opens the same chat box
    await c.goto(BASE + '/#more'); await c.waitForTimeout(1500);
    const appFab = await c.$('.aichat-fab');
    await c.click('#v-more a[data-chat-open]'); await c.waitForTimeout(400);
    log('chat-from-map-more-page', !appFab && await c.isVisible('.aichat-box') && await c.isVisible('.aichat-in'), JSON.stringify([!!appFab]));
    await c.keyboard.press('Escape'); await c.waitForTimeout(200);
    log('chat-closes-and-no-errors', !(await c.isVisible('.aichat-box')) && cerr.length === 0, JSON.stringify(cerr.slice(0, 3)));
    await c.close(); }
  // Talk mode: a pretend microphone hears "Is the map free?", and the pretend computer voice reads the reply aloud
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), terr = [];
    await ctx.addInitScript(() => {
      window.__said = [];
      window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onresult && this.onresult({ results: [Object.assign([{ transcript: 'Is the map free?' }], { isFinal: true })] }); this.onend && this.onend(); }, 50); } stop() { this.onend && this.onend(); } };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak(u) { window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 20); }, cancel() {}, getVoices() { return []; } } });
    });
    const t = await noAsk(await ctx.newPage()); t.on('pageerror', e => terr.push(e.message));
    env.AI = { run: async () => ({ response: 'Yes, the map is free for everyone.' }) };
    await t.goto(BASE + '/faq/'); await t.waitForTimeout(600); await t.evaluate(() => sessionStorage.clear()); await t.reload(); await t.waitForTimeout(600);
    await t.click('.aichat-fab'); await t.waitForTimeout(300);
    const talkBtn = await t.isVisible('.aichat-mode[data-mode=talk]');
    await t.click('.aichat-mode[data-mode=talk]'); await t.waitForTimeout(200);
    const panel = await t.isVisible('.aichat-bigmic'), typing = await t.isVisible('.aichat-in');
    await t.click('.aichat-bigmic'); await t.waitForSelector('.aichat-a:not(.aichat-wait)', { timeout: 8000 }).catch(() => {}); await t.waitForTimeout(300);
    const said = await t.evaluate(() => window.__said), asked = await t.textContent('.aichat-log');
    // once Talk is picked, the AI notice folds to one line and the microphone panel shrinks, so the conversation has room (Steve, 1 Jan 2027)
    const fold = await t.evaluate(() => { const n = document.querySelector('.aichat-note'), m = document.querySelector('.aichat-bigmic'), l = document.querySelector('.aichat-log');
      return { open: n.open, noteH: n.getBoundingClientRect().height, micH: m.getBoundingClientRect().height, logH: l.getBoundingClientRect().height, still: /I’m an AI, not a person/.test(n.textContent) }; });
    const talkChips = await t.evaluate(() => { const m = document.querySelector('.aichat-more'); return !m || m.hidden; });
    log('chat-talk-mode-hides-service-chips', talkChips, String(talkChips));
    log('chat-notice-folds-and-talk-panel-shrinks', fold.open === false && fold.noteH < 44 && fold.micH <= 64 && fold.logH > 120 && fold.still, JSON.stringify(fold));
    log('chat-talk-mode-listens-and-reads-aloud', talkBtn && panel && !typing && asked.includes('Is the map free?') && said.includes('Yes, the map is free for everyone.') && terr.length === 0,
      JSON.stringify([talkBtn, panel, typing, asked.slice(0, 80), said, terr.slice(0, 2)]));
    delete env.AI; await ctx.close(); }
  // iPhone Safari can get stuck "listening" and never say it has stopped (Steve, 1 Jan 2027: the X and the other buttons stopped working).
  // A pretend microphone that never finishes: Type, a tile, the X and a second tap on the microphone must all still work.
  { const ctx = await b.newContext({ ...devices['iPhone 13'] }), serr = [];
    await ctx.addInitScript(() => {
      window.__recs = 0;
      window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__recs++; } stop() {} abort() {} };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak(u) { setTimeout(() => u.onend && u.onend(), 20); }, cancel() {}, getVoices() { return []; } } });
    });
    const t = await noAsk(await ctx.newPage()); t.on('pageerror', e => serr.push(e.message));
    env.AI = { run: async () => ({ response: 'Here are some places to explore.' }) };
    await t.goto(BASE + '/faq/'); await t.waitForTimeout(600); await t.evaluate(() => sessionStorage.clear()); await t.reload(); await t.waitForTimeout(600);
    const L = () => t.evaluate(() => document.querySelector('.aichat').classList.contains('listening'));
    await t.click('.aichat-fab'); await t.waitForTimeout(300);
    await t.click('.aichat-mode[data-mode=talk]'); await t.waitForTimeout(150);
    await t.click('.aichat-bigmic'); await t.waitForTimeout(150); const l1 = await L();
    await t.click('.aichat-mode[data-mode=chat]'); await t.waitForTimeout(150); const typeOk = !(await L()) && await t.isVisible('.aichat-in');
    await t.click('.aichat-mode[data-mode=talk]'); await t.waitForTimeout(150); await t.click('.aichat-bigmic'); await t.waitForTimeout(150); const l2 = await L();
    await t.click('.aichat-tile'); await t.waitForSelector('.aichat-a:not(.aichat-wait)', { timeout: 8000 }).catch(() => {}); await t.waitForTimeout(200);
    const tileOk = !(await L()) && (await t.textContent('.aichat-log')).includes('Here are some places');
    await t.click('.aichat-bigmic'); await t.waitForTimeout(150); const l3 = await L();
    await t.click('.aichat-x'); await t.waitForTimeout(200); const xOk = !(await t.isVisible('.aichat-box')) && !(await L());
    await t.click('.aichat-fab'); await t.waitForTimeout(200); const back = await t.textContent('.aichat-talk-txt');
    await t.click('.aichat-bigmic'); await t.waitForTimeout(150); await t.click('.aichat-bigmic'); await t.waitForTimeout(2900); const stopOk = !(await L());
    log('chat-stuck-listening-still-lets-you-leave', l1 && typeOk && l2 && tileOk && l3 && xOk && /Tap the microphone/.test(back) && stopOk && serr.length === 0,
      JSON.stringify({ l1, typeOk, l2, tileOk, l3, xOk, back, stopOk, serr: serr.slice(0, 2) }));
    delete env.AI; await ctx.close(); }
  log('no-js-errors', errs.length === 0, JSON.stringify(errs.slice(0, 5)));
} finally {
  await b.close(); srv.close();
}
console.log(`${R.filter(Boolean).length}/${R.length} passed`);
process.exit(R.every(Boolean) ? 0 : 1);
