// Builds the public website for the Magpye Map into sidequest/site/dist, ready for Cloudflare Pages.
//
//   node sidequest/site/build.mjs                       (uses SITE_URL below)
//   SITE_URL=https://www.example.org node sidequest/site/build.mjs
//
// What it adds around the app (sidequest/map.html):
// - search and social tags, structured data (schema.org JSON-LD) and a canonical address
// - plain HTML pages for every place, the heritage stories, questions and answers, and the
//   privacy policy, so search engines and AI assistants can read them without running the app
// - robots.txt, sitemap.xml, llms.txt, a web app manifest and icons, security headers and a 404 page
// - the font served from this site instead of Google Fonts, so visitors' details aren't sent to Google
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(HERE, 'dist');
const SITE = (process.env.SITE_URL || 'https://themagpyemap.co.uk').replace(/\/$/, '');
const ORG = 'The Cross Community Network CIC';
const NAME = 'The Magpye Map';
const TAGLINE = 'An interactive heritage map of Wigan';
const DESC = 'A free interactive map of Wigan’s hidden heritage. Find quest sites along the Leeds and Liverpool Canal, read the stories behind Wigan Pier and Trencherfield Mill, collect points and share old photos of the town.';
const TODAY = new Date().toISOString().slice(0, 10);

const app = fs.readFileSync(path.join(ROOT, 'map.html'), 'utf8');
const a = app.indexOf('const QUEST=['), b = app.indexOf('\nconst ', app.indexOf('const DEF='));
const data = {};
vm.runInNewContext(app.slice(a, b) + '\n;this.EMAIL=CONTACT_EMAIL;this.QUEST=QUEST;this.POIS=POIS;this.STORIES=STORIES;this.DEF=DEF;this.LOCK_DEF=LOCK_DEF;', data);
const { QUEST, POIS, STORIES, DEF } = data;
const COMMONS = JSON.parse(app.slice(app.indexOf('/*COMMONS*/') + 11, app.indexOf('/*ENDCOMMONS*/')));
const EMAIL = process.env.CONTACT_EMAIL || data.EMAIL;
// members-only layers (camping, hidden gems) stay in the app, not on the public site
const PLACES = QUEST.concat(POIS).filter(p => !['camp', 'gems'].includes(p.cat));
const CAT = { quest: 'Quest site', heritage: 'Heritage', nature: 'Parks and nature', museum: 'Museum', community: 'Suggested by locals', memorial: 'Memorial', mining: 'Mining heritage', art: 'Public art', views: 'Views and hills', camp: 'Camping', gems: 'Hidden gem' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = p => String(p.name || p.id).toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const md = t => mdRaw(t).replace(/\{email\}|\[add email address\]/g, `<a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a>`).replace(/\{contact\}/g, '<a href="/#contact">send us a message</a>');
const mdRaw = t => String(t || '').split(/\n{2,}/).map(b => {
  b = b.trim(); if (!b) return '';
  if (b.startsWith('## ')) return '<h2>' + esc(b.slice(3)) + '</h2>';
  if (/^- /m.test(b)) return '<ul>' + b.split('\n').map(l => '<li>' + esc(l.replace(/^- /, '')) + '</li>').join('') + '</ul>';
  return '<p>' + esc(b).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p>';
}).join('\n');

const FAQ = [
  ['What is the Magpye Map?', `The Magpye Map is a free interactive map of Wigan’s heritage, made by ${ORG}. It shows quest sites, historic places, museums, parks and nature reserves in and around Wigan, with the stories behind them.`],
  ['Is the Magpye Map free?', 'Yes. The map, the heritage stories and collecting points are free for everyone. Only businesses pay, if they choose to be listed.'],
  ['How do I collect points?', 'Open the map and walk to a red quest pin. When you are within 80 metres, tap the pin and press Collect. You can also earn points by sharing approved photos or doing partner jobs.'],
  ['Can I share an old photo of Wigan?', 'Yes. Press “Share a photo or memory”, add the photo and the story behind it, and send it. A person checks every post before it appears, and only your first name is shown.'],
  ['Why does Wigan have a pier?', 'Wigan Pier was a coal tippler on the Leeds and Liverpool Canal, where wagons tipped coal into barges. Music-hall comedians joked about Wigan’s “seaside pier”, and George Orwell’s 1937 book The Road to Wigan Pier made the name famous.'],
  ['How do I list my business on the map?', 'Choose More, then Add your business. Send your logo, website and a short description. We check it and email an invoice for £10 a month or £100 a year, and your logo goes live on the map once it is paid.'],
  ['Who runs the Magpye Map?', `${ORG}, a community interest company registered with the Information Commissioner’s Office.`],
  ['How do I contact the Magpye Map?', 'Use the Message us form in the app (More, then Message us). You can ask a question, flag a post, place or business, or report a problem with a screenshot. We aim to reply within five working days.'],
  ['How is my data used?', 'We use what you send to run and improve the app. Emails are never shown publicly, and marketing emails are only sent if you tick the box to agree. Read the privacy policy for full details.'],
];

const FONT_CSS = `@font-face{font-family:'Plus Jakarta Sans';src:url('/fonts/PlusJakartaSans.ttf') format('truetype');font-weight:200 800;font-display:swap}`;
const SHELL_CSS = `${FONT_CSS}
:root{color-scheme:light dark;--bg:light-dark(#fff,#111416);--ink:light-dark(#14181a,#eef0ee);--mut:light-dark(#545b5f,#a9b0b2);--line:light-dark(#e4e6e2,#2a3033);--acc:#b3261e;--sf:light-dark(#f4f5f3,#1a1f21)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 'Plus Jakarta Sans',system-ui,sans-serif}
a{color:var(--acc)}header,main,footer{max-width:760px;margin:auto;padding:0 20px}
header{display:flex;align-items:center;gap:10px;padding-top:18px;padding-bottom:18px;border-bottom:1px solid var(--line);max-width:none}
header a{color:var(--ink);text-decoration:none;font-weight:800;display:flex;gap:10px;align-items:center}
h1{font-size:clamp(30px,6vw,44px);line-height:1.08;margin:32px 0 8px;text-wrap:balance}h2{font-size:22px;margin:32px 0 8px}
.lede{color:var(--mut);font-size:19px}.meta{color:var(--mut);font-size:15px}
.btn{display:inline-block;background:var(--acc);color:#fff;font-weight:700;padding:12px 18px;border-radius:999px;text-decoration:none;margin:12px 0}
ul.cards{list-style:none;padding:0;display:grid;gap:12px}ul.cards li{border:1px solid var(--line);border-radius:14px;padding:14px 16px}
ul.cards a{font-weight:700;font-size:18px}nav.crumbs{font-size:15px;margin-top:20px}
footer{border-top:1px solid var(--line);margin-top:48px;padding-top:20px;padding-bottom:40px;color:var(--mut);font-size:15px}
footer a{display:inline-block;margin-right:14px;padding:8px 0}nav.crumbs a{display:inline-block;padding:8px 0}`;
const LOGO = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="#b3261e"/><path d="M14 6a6 6 0 0 0-6 6c0 4.5 6 10 6 10s6-5.5 6-10a6 6 0 0 0-6-6z" fill="#fff"/><circle cx="14" cy="12" r="2.2" fill="#b3261e"/></svg>';

function head({ title, desc, url, type = 'website', extra = '', geo = null }) {
  const g = geo || { region: 'GB-WGN', name: 'Wigan', lat: 53.5451, lng: -2.6325 };
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(SITE + url)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#b3261e">
<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(SITE + url)}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Magpye Map: This is your heritage &amp; more">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="${esc(g.region)}"><meta name="geo.placename" content="${esc(g.name)}">
<meta name="geo.position" content="${g.lat};${g.lng}"><meta name="ICBM" content="${g.lat}, ${g.lng}">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
${extra}`;
}

// Ticketmaster's affiliate network (Impact): verifies the site and credits ticket sales from our links.
const IMPACT = `<script type="text/javascript">(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A5746381-251e-4ec2-8f2b-9203920c885a1.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');</script>`;
const IMPACT_HOSTS = 'https://*.impactcdn.com https://*.impactradius-event.com https://*.impact.com https://*.sjv.io https://*.ojrq.net';
function page({ title, desc, url, body, ld: data = [], crumbs = [], geo = null }) {
  const bc = [['Home', '/'], ...crumbs];
  const trail = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: bc.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
${IMPACT}
${head({ title, desc, url, geo })}
<style>${SHELL_CSS}</style>
${[trail, ...data].map(ld).join('\n')}
</head>
<body>
<header><a href="/">${LOGO}<span>${NAME}</span></a></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb">${bc.map(([n, u], i) => i < bc.length - 1 ? `<a href="${u}">${esc(n)}</a> › ` : esc(n)).join('')}</nav>
${body}
</main>
<footer><p><a href="/">Open the map</a><a href="/places/">Places</a><a href="/stories/">Heritage stories</a><a href="/services/">Services</a><a href="/faq/">Questions</a><a href="/privacy/">Privacy</a></p>
<p>${NAME} is made by ${ORG}. <a href="/#contact">Message us</a>. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</p></footer>
</body>
</html>
`;
}

const orgLd = { '@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', name: ORG, url: SITE + '/', logo: SITE + '/icon-512.png', contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: SITE + '/#contact', areaServed: 'GB', availableLanguage: 'en-GB' }, areaServed: { '@type': 'City', name: 'Wigan' } };
const placeLd = p => ({
  '@context': 'https://schema.org', '@type': p.cat === 'museum' ? 'Museum' : p.cat === 'nature' ? 'Park' : 'TouristAttraction',
  '@id': SITE + '/places/' + slug(p) + '/#place', name: p.name, description: p.about, url: SITE + '/places/' + slug(p) + '/',
  address: { '@type': 'PostalAddress', streetAddress: p.addr, addressLocality: 'Wigan', addressRegion: 'Greater Manchester', addressCountry: 'GB' },
  geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng }, isAccessibleForFree: true, publicAccess: !/Private/.test(p.about || ''),
  ...([p.site, p.ref].filter(u => /^https:\/\//.test(u || '')).length ? { sameAs: [p.site, p.ref].filter(u => /^https:\/\//.test(u || '')) } : {}),
  containedInPlace: { '@type': 'City', name: 'Wigan' },
});

const files = {};
const put = (f, s) => { files[f] = s; };

// 1. the app itself
{
  let s = app;
  s = s.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="preload" href="/fonts/PlusJakartaSans.ttf" as="font" type="font/ttf" crossorigin>');
  s = s.replace('<style>', '<style>\n' + FONT_CSS + '\n');
  s = s.replace(/<title>[^<]*<\/title>/, '');
  // no street-tile request: the site draws its own map and talks to no other site
  s = s.replace("t.src='https://tile.openstreetmap.org/12/2020/1322.png'", "t.onerror()");
  const appLd = [orgLd,
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#site', name: NAME, url: SITE + '/', inLanguage: 'en-GB', publisher: { '@id': SITE + '/#org' } },
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: NAME, url: SITE + '/', applicationCategory: 'TravelApplication', operatingSystem: 'Any (web browser)', description: DESC, offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, publisher: { '@id': SITE + '/#org' }, inLanguage: 'en-GB' },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Places on the Magpye Map', itemListElement: PLACES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/places/' + slug(p) + '/', name: p.name })) }];
  s = s.replace('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    head({ title: `${NAME}: ${TAGLINE}`, desc: DESC, url: '/' }).replace('<meta charset="utf-8">\n', '').replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">') + '\n' + appLd.map(ld).join('\n'));
  // a plain-text guide for people and crawlers without JavaScript
  s = s.replace('<body>', `<body>
<noscript><div style="max-width:720px;margin:24px auto;padding:0 20px;font:17px/1.6 system-ui,sans-serif"><h1>${NAME}</h1><p>${esc(DESC)}</p><p>The interactive map needs JavaScript. You can still read about every place:</p><ul>${PLACES.map(p => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a>: ${esc(p.about)}</li>`).join('')}</ul><p><a href="/stories/">Heritage stories</a> · <a href="/faq/">Questions and answers</a> · <a href="/privacy/">Privacy policy</a></p></div></noscript>`);
  // links from the app's More page to the plain pages
  s = s.replace('<a href="#about"><svg', `<a href="/places/"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg><div>Guide to places<span>Every place on the map, with its story, on one page each</span></div></a>
    <a href="/faq/"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5"/></svg><div>Questions and answers<span>How it works, points, photos and business listings</span></div></a>
    <a href="#about"><svg`);
  // website sign-in and database: gives the app the same db/user/assets calls it has inside Claude
  // a version number in the address makes browsers fetch the new file after every update
  const webDbVer = (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(path.join(HERE, 'web-db.js'))).digest('hex').slice(0, 10);
  const icalVer = (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(path.join(HERE, 'ical.js'))).digest('hex').slice(0, 10);
  s = s.replace('<head>', '<head>\n' + IMPACT);
  s = s.replace('</head>', `<script>window.MAGPYE_ICAL='/ical.js?v=${icalVer}'</script>\n<script src="/web-db.js?v=${webDbVer}"></script>\n</head>`);
  put('index.html', s);
  put('web-db.js', fs.readFileSync(path.join(HERE, 'web-db.js'), 'utf8'));
  put('ical.js', fs.readFileSync(path.join(HERE, 'ical.js'), 'utf8'));
}

// 2. places
put('places/index.html', page({
  title: `Places to explore in Wigan | ${NAME}`, url: '/places/',
  desc: `Every quest site, heritage spot, museum, park and nature reserve on ${NAME}, the interactive heritage map of Wigan.`,
  crumbs: [['Places', '/places/']],
  body: `<h1>Places to explore in Wigan</h1><p class="lede">${esc(DEF.explore)}</p>
<ul class="cards">${PLACES.map(p => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a><div class="meta">${esc(CAT[p.cat] || '')} · ${esc(p.addr)}</div><p>${esc(p.about)}</p></li>`).join('')}</ul>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: PLACES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/places/' + slug(p) + '/', name: p.name })) }],
}));
const COUNTY = { C: 'Cheshire', L: 'Lancashire', M: 'Merseyside', N: 'Northern England', W: 'West Midlands', CY: 'Wales', S: 'Scotland', LN: 'London' };
const NW = ['C', 'L', 'M'];
for (const p of PLACES) {
  const where = COUNTY[p.rg] || 'Wigan';
  const st = STORIES.filter(s => s.place === p.id);
  const near = PLACES.filter(q => q !== p).map(q => [q, Math.hypot((q.lat - p.lat) * 111, (q.lng - p.lng) * 66)]).sort((x, y) => x[1] - y[1]).slice(0, 3);
  put(`places/${slug(p)}/index.html`, page({
    title: `${p.name}, ${where} | ${NAME}`.length <= 70 ? `${p.name}, ${where} | ${NAME}` : `${p.name} | ${NAME}`, geo: { region: p.rg ? 'GB' : 'GB-WGN', name: where, lat: p.lat, lng: p.lng }, url: `/places/${slug(p)}/`,
    desc: `${p.about} ${p.cat === 'quest' ? `A quest site worth ${p.pts} points on ${NAME}.` : (p.rg ? (NW.includes(p.rg) ? `On ${NAME}, the heritage map of Wigan and the North West.` : `On ${NAME}, the heritage map of Wigan and beyond.`) : `On ${NAME}, the heritage map of Wigan.`)}`.slice(0, 300),
    crumbs: [['Places', '/places/'], [p.name, `/places/${slug(p)}/`]],
    body: `<h1>${esc(p.name)}</h1><p class="meta">${esc(CAT[p.cat] || '')} · ${esc(p.addr)}</p><p class="lede">${esc(p.about)}</p>
${p.grade && /^https:\/\/historicengland\.org\.uk\//.test(p.ref || '') ? `<p><b>${esc(p.grade)}.</b> <a href="${esc(p.ref)}">Read the official listing at Historic England</a>. Listing information © Historic England, Open Government Licence v3.0.</p>` : ''}
${p.cat === 'quest' ? `<p>This is a quest site. Get within 80 metres of it with the app open and tap <b>Collect</b> to earn <b>${p.pts} points</b>.</p>` : ''}
<a class="btn" href="/#at-${esc(p.id)}">See it on the map</a>${/^https:\/\//.test(p.site || '') ? ` <a class="btn" href="${esc(p.site)}">Official website</a>` : ''}
${st.map(s => `<h2>${esc(s.t)}</h2><p class="meta">${esc(s.when)}</p>${s.p.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}
${(COMMONS[p.id] || []).length ? `<h2>Free photos</h2><p>Open-licence photos of ${esc(p.name)} on Wikimedia Commons:</p><ul>${COMMONS[p.id].map(x => `<li><a href="${esc(x.u)}">${esc(x.t)}</a> by ${esc(x.a)}, <a href="${esc(x.lu)}" rel="license">${esc(x.l)}</a></li>`).join('')}</ul>` : ''}
<h2>Getting there</h2><p>${esc(p.name)} is at ${esc(p.addr)} (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}). <a href="https://www.openstreetmap.org/?mlat=${p.lat}&amp;mlon=${p.lng}#map=17/${p.lat}/${p.lng}">Open in OpenStreetMap</a>.${p.src === "osm" ? " Location data © OpenStreetMap contributors (ODbL)." : ""}</p>
<h2>Nearby</h2><ul>${near.map(([q, km]) => `<li><a href="/places/${slug(q)}/">${esc(q.name)}</a>, about ${km < 1 ? Math.round(km * 1000 / 50) * 50 + ' m' : km.toFixed(1) + ' km'} away</li>`).join('')}</ul>`,
    ld: [placeLd(p)],
  }));
}

// 3. heritage stories
put('stories/index.html', page({
  title: `Wigan heritage stories | ${NAME}`, url: '/stories/',
  desc: 'The stories behind Wigan’s heritage: Wigan Pier, Trencherfield Mill, the Leeds and Liverpool Canal, coal mining and more.',
  crumbs: [['Heritage stories', '/stories/']],
  body: `<h1>Wigan’s heritage</h1><p class="lede">${esc(DEF.heritage)}</p>` + STORIES.map(s => {
    const p = PLACES.find(q => q.id === s.place);
    return `<article><h2 id="${esc(slug({ name: s.t }))}">${esc(s.t)}</h2><p class="meta">${esc(s.when)}${p ? ` · <a href="/places/${slug(p)}/">${esc(p.name)}</a>` : ''}</p>${s.p.map(x => `<p>${esc(x)}</p>`).join('')}${(s.src || []).length ? `<p class="meta">Sources: ${s.src.map(r => `<a href="${esc(r[1])}">${esc(r[0])}</a>`).join(' · ')}</p>` : ''}</article>`;
  }).join('\n'),
  ld: STORIES.map(s => ({ '@context': 'https://schema.org', '@type': 'Article', headline: s.t, articleBody: s.p.join('\n\n'), inLanguage: 'en-GB', author: { '@id': SITE + '/#org' }, publisher: { '@id': SITE + '/#org' }, about: PLACES.find(q => q.id === s.place) ? { '@id': SITE + '/places/' + slug(PLACES.find(q => q.id === s.place)) + '/#place' } : undefined, url: SITE + '/stories/' })).concat([orgLd]),
}));

// 4. questions and answers
put('faq/index.html', page({
  title: `Questions and answers | ${NAME}`, url: '/faq/',
  desc: `How ${NAME} works: what it is, collecting points, sharing old photos of Wigan, listing a business and how your data is used.`,
  crumbs: [['Questions', '/faq/']],
  body: `<h1>Questions and answers</h1>` + FAQ.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('\n'),
  ld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
}));

// 4b. services
const SERVICES = [
  ['Photography competitions', 'Weekly themes split into short tasks, with points or cash prizes and free and paid places.', '/#compete'],
  ['Photography classes and courses', 'Beginner to advanced, out and about around Wigan. One-off sessions or a full course.', '/#services'],
  ['Photography equipment', 'Advice on cameras, lenses and kit, and help sourcing what you need.', '/#services'],
  ['Book a photographer', 'Events, businesses, products, portraits and property across Wigan and the North West.', '/#services'],
  ['Book a drone operator', 'Aerial photos and video by a qualified operator: property, land, events and inspections.', '/#services'],
  ['Workwear: design, print and supply', 'Branded workwear and uniforms. We design your logo, print it and supply the garments.', '/#services'],
  ['App development', `We designed and built ${NAME} ourselves. Tell us your idea and we will quote for building yours.`, '/#services'],
];
put('services/index.html', page({
  title: `Services: photography, drone, workwear and apps | ${NAME}`, url: '/services/',
  desc: `${ORG} offers photography classes, photographers and drone operators to book, branded workwear printing and app development in Wigan. Ask for a quote.`,
  crumbs: [['Services', '/services/']],
  body: `<h1>Services</h1><p class="lede">${esc(ORG)} offers photography, drone work, workwear and app building. Ask for a quote in the app and we reply, usually within two working days.</p>` +
    SERVICES.map(([t, d, h]) => `<h2>${esc(t)}</h2><p>${esc(d)}</p><p><a href="${h}">${h === '/#compete' ? 'See competitions' : 'Ask for a quote'}</a></p>`).join('\n'),
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `Services from ${ORG}`, itemListElement: SERVICES.map(([t, d], i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: t, description: d, areaServed: 'Wigan', provider: { '@type': 'Organization', name: ORG } } })) }],
}));

// 5. privacy and about
put('privacy/index.html', page({
  title: `Privacy policy | ${NAME}`, url: '/privacy/', desc: `How ${ORG} collects, uses and protects your information on ${NAME}.`,
  crumbs: [['Privacy', '/privacy/']], body: `<h1>Privacy policy</h1>${md(DEF.privacy)}`,
}));
put('about/index.html', page({
  title: `About | ${NAME}`, url: '/about/', desc: `${NAME} is made by ${ORG} to turn Wigan’s overlooked places into destinations.`,
  crumbs: [['About', '/about/']], body: `<h1>About ${NAME}</h1>${md(DEF.about)}`, ld: [orgLd],
}));
put('404.html', page({ title: `Page not found | ${NAME}`, url: '/404', desc: 'This page could not be found.', body: '<h1>Page not found</h1><p>That page isn’t here. <a href="/">Open the map</a> or browse <a href="/places/">places in Wigan</a>.</p>' }).replace('index, follow', 'noindex'));

// 6. crawler files
const urls = ['/', '/places/', ...PLACES.map(p => `/places/${slug(p)}/`), '/stories/', '/services/', '/faq/', '/about/', '/privacy/'];
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
put('robots.txt', `# ${NAME}\n# Search engines and AI assistants are welcome to read and cite these pages.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
put('llms.txt', `# ${NAME}

> ${DESC}

${NAME} is made by ${ORG}, a community interest company in Wigan, Greater Manchester, UK. It is free to use in any web browser. Contact: the Message us form at ${SITE}/#contact

## Key facts
- What: an interactive heritage map of Wigan with quest sites, heritage stories, a community photo archive, monthly photo competitions and a local business directory.
- Where: Wigan, Greater Manchester, England, including Wigan Pier, the Leeds and Liverpool Canal, Trencherfield Mill, the Wigan Flashes and Haigh Woodland Park.
- Cost: free for visitors. Businesses can be listed for £10 a month or £100 a year.
- How points work: get within 80 metres of a quest site and tap Collect.

## Pages
- [Places to explore in Wigan](${SITE}/places/): every place on the map, with address, coordinates and story
${PLACES.map(p => `- [${p.name}](${SITE}/places/${slug(p)}/): ${p.about}`).join('\n')}
- [Heritage stories](${SITE}/stories/): ${STORIES.map(s => s.t).join('; ')}
- [Questions and answers](${SITE}/faq/)
- [About](${SITE}/about/)
- [Privacy policy](${SITE}/privacy/)
`);

// 7. app manifest, headers and redirects
put('manifest.webmanifest', JSON.stringify({ name: NAME, short_name: 'Magpye Map', description: DESC, lang: 'en-GB', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#b3261e', categories: ['travel', 'education', 'navigation'], icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
put('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=()
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://utt.impactcdn.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://upload.wikimedia.org ${IMPACT_HOSTS}; font-src 'self'; connect-src 'self' ${IMPACT_HOSTS}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
put('_redirects', `/map / 301\n/index.html / 301\n`);
put('icon.svg', LOGO.replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"'));

fs.rmSync(OUT, { recursive: true, force: true });
for (const [f, s] of Object.entries(files)) { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'marketing/fonts/PlusJakartaSans.ttf'), path.join(OUT, 'fonts/PlusJakartaSans.ttf'));
fs.copyFileSync(path.join(ROOT, 'marketing/graphics/fb-landscape.png'), path.join(OUT, 'og.png'));
// PNG icons, drawn with the browser that ships with Playwright
const { chromium } = createRequire(import.meta.url)('playwright');
const br = await chromium.launch(); const pg = await br.newPage();
for (const [f, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-512-maskable.png', 512, 0.12], ['apple-touch-icon.png', 180, 0.1]]) {
  await pg.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await pg.setContent(`<body style="margin:0;background:#b3261e;display:grid;place-items:center;height:${size}px">${LOGO.replace('width="28" height="28"', `width="${inner}" height="${inner}"`)}</body>`);
  await pg.screenshot({ path: path.join(OUT, f) });
}
await br.close();
console.log(`Built ${Object.keys(files).length + 6} files for ${SITE} in ${path.relative(process.cwd(), OUT)}`);
