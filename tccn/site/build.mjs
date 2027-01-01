// Builds the TCCN site into tccn/site/dist.   node tccn/site/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { IMG, page, md, SITE, ORG, esc } from './lib.mjs';
import { dronePage, webPage, mediaPage, printPage, coursesPage } from './pages-services.mjs';
import { rootsPage, ROOTS_FAQ } from './pages-roots.mjs';
import { moneyPage } from './pages-money.mjs';
import { startPage } from './pages-start.mjs';
import { localPages } from './pages-local.mjs';
import { homePage, aboutPage, eventsPage, growthPage, vcfsePage, partnersPage, futurePage, contactPage, questionsPage, journalIndex, journalPost, legalPage, notFoundPage } from './pages-main.mjs';
import { buildKb, fromDir } from '../../sidequest/site/chat-kb.mjs';


const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const DIST = path.join(HERE, 'dist');
const CACHE = path.join(HERE, '.img-cache');
const A = p => path.join(ROOT, 'assets', p);

// name -> [source, max size]
const PHOTO = 1100, LOGO = 360;
const SOURCES = {
  'pretoria-pit-thumb': [A('pretoria-pit-thumb.png'), 1280], 'ccn-logo': [A('ccn-logo.webp'), LOGO], maggie: [A('maggie.webp'), LOGO], 'vcfse-logo': [A('vcfse-logo.png'), LOGO],
  'og-default': [A('from-github/og-default.jpg'), 1200], hero: [A('from-github/hero.jpg'), PHOTO],
  courses: [A('from-github/courses.jpg'), PHOTO], 'services-design': [A('from-github/services-design.jpg'), PHOTO],
  'drone-aerial': [A('from-github/drone-aerial.jpg'), PHOTO], 'drone-pilot': [A('from-github/drone-pilot.jpg'), PHOTO], 'drone-rooftop': [A('from-github/drone-rooftop.jpg'), PHOTO],
  'therapy-dog': [A('from-github/therapy-dog.jpg'), PHOTO], 'techmates-poster': [A('from-github/techmates-poster.jpeg'), 900],
  'site-sketch-1': [A('from-github/site-sketch-1.jpeg'), PHOTO], 'site-sketch-2': [A('from-github/site-sketch-2.jpeg'), PHOTO], 'site-sketch-3': [A('from-github/site-sketch-3.jpeg'), PHOTO],
  'therapy-dog-tower': [A('from-lovable/therapy-dog-tower.jpg'), PHOTO], 'community-support-dog-haigh-hall': [A('from-lovable/community-support-dog-haigh-hall.jpeg'), PHOTO],
  'techmates-hindley-poster': [A('from-lovable/techmates-hindley-poster.jpeg'), 900],
  'elise-wildoria-happy-customer': [A('from-lovable/elise-wildoria-happy-customer.jpeg'), PHOTO], 'project-independence': [A('from-lovable/project-independence.jpeg'), PHOTO],
  'snakes-lions': [A('from-lovable/snakes-lions.png'), 900], 'the-wigan': [A('from-lovable/the-wigan.png'), 900],
  'c-ste-print-workshop': [A('from-lovable/c-ste-print-workshop.jpeg'), PHOTO], 'c-ste-handyman-print': [A('from-lovable/c-ste-handyman-print.jpeg'), PHOTO],
  'tccn-print-work-2533': [A('from-lovable/tccn-print-work-2533.jpeg'), PHOTO],
  'growth-company': [A('from-lovable/growth-company.png'), LOGO], 'hailstone-holistics': [A('from-lovable/hailstone-holistics.png'), LOGO],
  'project-independence-veterans': [A('from-lovable/project-independence-veterans.png'), LOGO], 'the-girls-club': [A('from-lovable/the-girls-club.png'), LOGO],
  'thrive-cic': [A('from-lovable/thrive-cic.png'), LOGO], 'wigan-council': [A('from-lovable/wigan-council.png'), LOGO],
};
for (const f of fs.readdirSync(A('portfolio'))) SOURCES[f.replace(/\.[a-z]+$/i, '')] = [A('portfolio/' + f), PHOTO];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'img'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'fonts'), { recursive: true });
fs.mkdirSync(CACHE, { recursive: true });

// ---- images: scaled down to fit (never cropped), metadata (incl. GPS) stripped, WebP
for (const [name, [src, max]] of Object.entries(SOURCES)) {
  const key = crypto.createHash('sha1').update(fs.readFileSync(src)).update(String(max)).digest('hex').slice(0, 12);
  const cached = path.join(CACHE, `${name}-${key}.webp`);
  if (!fs.existsSync(cached)) execFileSync('convert', [src, '-auto-orient', '-strip', '-resize', `${max}x${max}>`, '-quality', max === LOGO ? '88' : '72', '-define', 'webp:method=6', cached]);
  fs.copyFileSync(cached, path.join(DIST, 'img', name + '.webp'));
  const [w, h] = execFileSync('identify', ['-format', '%w %h', cached]).toString().split(' ').map(Number);
  IMG[name] = { w, h };
  // a 560px copy for phones and small boxes (speed test, 31 Dec 2026); img() offers it when the page says how wide the picture shows
  if (max === PHOTO && w > 700) {
    const small = path.join(CACHE, `${name}-${key}-560.webp`);
    if (!fs.existsSync(small)) execFileSync('convert', [src, '-auto-orient', '-strip', '-resize', '560x560>', '-quality', '72', '-define', 'webp:method=6', small]);
    fs.copyFileSync(small, path.join(DIST, 'img', name + '-560.webp'));
    IMG[name].sm = +execFileSync('identify', ['-format', '%w', small]).toString();
  }
}
for (const f of fs.readdirSync(CACHE)) if (!Object.keys(SOURCES).some(n => f.startsWith(n + '-') && (f.length === n.length + 18 || f.length === n.length + 22))) fs.rmSync(path.join(CACHE, f));

// ---- content
const FAQ = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'faqs.json'), 'utf8'));
FAQ.courses = [
  { q: 'What kind of workshops do you run?', a: 'Art, media and Wigan heritage workshops for individuals and community groups, plus team-building and mental health at work sessions for companies. Each one is shaped around the group taking part.' },
  { q: 'Do I need any experience to join a workshop?', a: 'No. Our sessions are for all abilities. You don’t need to be an artist, a designer or a technology expert to have a go.' },
  { q: 'Can you make a session accessible for our group?', a: 'Yes. Tell us about any barriers to taking part and we’ll talk through the format, pace, location and support so the session is welcoming for everyone.' },
  { q: 'How much does a workshop cost?', a: 'It depends on the length, group size and materials, so every session is quoted individually. Get in touch with your idea and we’ll come back with a clear price.' },
];
FAQ.events = [
  { q: 'What is The Cross Community Network CIC?', a: 'A Community Interest Company based in Wigan focused on community development, skills, volunteering and social enterprise. Our paid services help fund our community work.' },
  { q: 'How can I get involved?', a: 'You can volunteer, collaborate or support our projects. Message us on WhatsApp, email info@thecrossnetwork.co.uk or use the contact page.' },
  { q: 'What happens to the money TCCN makes?', a: 'Any surplus is reinvested into community projects, training, equipment and local initiatives across Wigan.' },
  { q: 'What is TechMates?', a: 'Free, friendly drop-in help with getting online, everyday technology and staying safe online, held at Hindley Library. No booking needed.' },
];
const GROUPS = [
  ['drone', 'Drone & aerial', '/drone-services', FAQ['drone-services']], ['web', 'Web design', '/web-design', FAQ['web-design']],
  ['media', 'Media', '/media', FAQ.media], ['print', 'Design & print', '/design-print', FAQ['design-print']],
  ['courses', 'Courses', '/courses', FAQ.courses], ['roots', 'Roots & family history', '/roots', ROOTS_FAQ], ['community', 'Community', '/events', FAQ.events], ['vcfse', 'VCFSE groups', '/vcfse', FAQ.vcfse],
].map(([id, name, pg, list]) => ({ id, name, page: pg, list }));

const JDIR = path.join(ROOT, 'content', 'journal');
const unesc = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const posts = fs.readdirSync(JDIR).filter(f => f.endsWith('.md')).map(f => {
  const raw = fs.readFileSync(path.join(JDIR, f), 'utf8');
  const [, front, text] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = Object.fromEntries(front.split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const { html, toc } = md(text);
  if (!IMG[meta.cover]) throw new Error(`${f}: unknown cover ${meta.cover}`);
  const words = text.split(/\s+/).length;
  // "faq: yes" posts: each question heading (ending in ?) and the text under it become FAQ data for Google
  const faq = meta.faq === 'yes' ? [...html.matchAll(/<h2[^>]*>([^<]*\?)<\/h2>([\s\S]*?)(?=<h2|$)/g)].map(([, q, a]) => ({ q: unesc(q), a: unesc(a.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() })) : [];
  return { ...meta, faq, slug: f.replace(/\.md$/, ''), html, toc, mins: Math.max(1, Math.round(words / 220)), dateText: new Date(meta.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) };
}).sort((a, b) => b.date.localeCompare(a.date));

// ---- pages
const LEGAL = n => fs.readFileSync(path.join(ROOT, 'content', 'legal', n + '.html'), 'utf8');
const pages = [
  homePage(posts), aboutPage(), dronePage(FAQ['drone-services']), webPage(FAQ['web-design']), mediaPage(FAQ.media), printPage(FAQ['design-print']), coursesPage(FAQ.courses), rootsPage(),
  eventsPage(posts, FAQ.events), growthPage(), vcfsePage(FAQ.vcfse), partnersPage(), futurePage(), contactPage(), startPage(), moneyPage(), ...localPages(), questionsPage(GROUPS), journalIndex(posts),
  ...posts.map(p => journalPost(p, posts.filter(o => o !== p).slice(0, 3))),
  legalPage('/privacy', 'Privacy & Terms', LEGAL('privacy')), legalPage('/cookies', 'Cookie Policy', LEGAL('cookies')), notFoundPage(),
];

const css = fs.readFileSync(path.join(HERE, 'style.css'), 'utf8');
const js = fs.readFileSync(path.join(HERE, 'app.js'), 'utf8');
const mcss = fs.readFileSync(path.join(HERE, 'money.css'), 'utf8'), mjs = fs.readFileSync(path.join(HERE, 'money.js'), 'utf8'), sjs = fs.readFileSync(path.join(HERE, 'start.js'), 'utf8');
// the website AI helper's chat box, shared with The Magpye Map (sidequest/site/chat/)
const CHAT_DIR = path.join(ROOT, '..', 'sidequest', 'site', 'chat'), cjs = fs.readFileSync(path.join(CHAT_DIR, 'chat.js'), 'utf8'), ccss = fs.readFileSync(path.join(CHAT_DIR, 'chat.css'), 'utf8');
const V = crypto.createHash('sha1').update(css + js + mcss + mjs + sjs + cjs + ccss).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(DIST, 'style.css'), css);
fs.writeFileSync(path.join(DIST, 'app.js'), js);
fs.writeFileSync(path.join(DIST, 'money.css'), mcss);
fs.writeFileSync(path.join(DIST, 'money.js'), mjs);
fs.writeFileSync(path.join(DIST, 'start.js'), sjs);
fs.writeFileSync(path.join(DIST, 'chat.js'), cjs);
fs.writeFileSync(path.join(DIST, 'chat.css'), ccss);
for (const f of ['PlusJakartaSans.ttf', 'PlusJakartaSans.woff2']) fs.copyFileSync(path.join(ROOT, '..', 'sidequest', 'marketing', 'fonts', f), path.join(DIST, 'fonts', f));

for (const p of pages) {
  const out = p.path === '/404' ? '404.html' : p.path === '/' ? 'index.html' : p.path.slice(1) + '/index.html';
  fs.mkdirSync(path.dirname(path.join(DIST, out)), { recursive: true });
  fs.writeFileSync(path.join(DIST, out), page(p).replaceAll('__V__', V));
}

// ---- notes for the website AI helper on both sites (the Magpye Map's /api/chat reads this file from the live site
// and answers only from it). Journal posts and the 404 page are left out; everything else is in.
fs.writeFileSync(path.join(DIST, 'chat-kb.json'), JSON.stringify(buildKb(fromDir(DIST), SITE, pages.map(p => p.path).filter(u => u !== '/404' && (!u.startsWith('/journal/') || u.endsWith('-questions-answered'))))));

// ---- feeds, sitemap, robots, manifest, headers, redirects
const today = new Date().toISOString().slice(0, 10);
const listed = pages.filter(p => p.path !== '/404');
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(p => `<url><loc>${SITE}${p.path}</loc><lastmod>${posts.find(x => p.path === '/journal/' + x.slug)?.date || today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `# Search engines and AI assistants are welcome to read and cite these pages.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
// llms.txt: a plain summary of the site for AI assistants (llmstxt.org)
const strip = t => String(t).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
fs.writeFileSync(path.join(DIST, 'llms.txt'), `# ${ORG}\n\n> A Community Interest Company in Wigan, Greater Manchester, offering drone and aerial services, web design, media production, design and print, courses and community events. Profits are reinvested in community, wellbeing and heritage projects.\n\n## Pages\n${listed.filter(p => !/privacy|cookies/.test(p.path)).map(p => `- [${strip(p.title)}](${SITE}${p.path}): ${strip(p.desc || '')}`).join('\n')}\n\n## Related\n- [The Magpye Map](https://themagpyemap.co.uk): free heritage and hidden-gems map of Wigan and the North West\n- [VCFSE Connect](https://vcfse.co.uk): events, funding and support for Wigan's voluntary sector\n`);
// IndexNow key (public by design) so Bing and others hear about changes straight away
fs.writeFileSync(path.join(DIST, '108a5cd6f1f644f88d794a0ecf350e1f.txt'), '108a5cd6f1f644f88d794a0ecf350e1f');
fs.writeFileSync(path.join(DIST, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${ORG} — Journal</title><link>${SITE}/journal</link><description>Stories, guides and updates from a Wigan Community Interest Company.</description><language>en-GB</language><atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/journal/${p.slug}</link><guid isPermaLink="true">${SITE}/journal/${p.slug}</guid><pubDate>${new Date(p.date + 'T09:00:00Z').toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join('\n')}\n</channel></rss>\n`);
fs.writeFileSync(path.join(DIST, 'site.webmanifest'), JSON.stringify({ name: ORG, short_name: 'TCCN', start_url: '/', display: 'standalone', background_color: '#faf7f2', theme_color: '#0b1220', icons: [{ src: '/img/ccn-logo.webp', sizes: `${IMG['ccn-logo'].w}x${IMG['ccn-logo'].h}`, type: 'image/webp' }] }, null, 2));
fs.writeFileSync(path.join(DIST, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(self), geolocation=(), interest-cohort=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; img-src 'self' data: https://i.ytimg.com; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self' https://themagpyemap.co.uk; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://wa.me mailto: https://themagpyemap.co.uk
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
// Old Lovable addresses -> new pages, so existing links and search results keep working.
const REDIRECTS = [['/blog', '/journal'], ['/services', '/drone-services'], ['/services/drone', '/drone-services'], ['/inspections', '/drone-services'], ['/print-and-merchandise', '/design-print'], ['/missions', '/about'], ['/funding', '/growth-hub'], ['/opportunities', '/growth-hub'], ['/events/register', '/events'], ['/events/new', '/events'], ['/auth', '/'], ['/admin', '/'], ['/faq', '/questions'], ['/qa', '/questions']];
fs.writeFileSync(path.join(DIST, '_redirects'), REDIRECTS.map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');

const size = d => fs.readdirSync(d).reduce((t, f) => { const p = path.join(d, f); return t + (fs.statSync(p).isDirectory() ? size(p) : fs.statSync(p).size); }, 0);
console.log(`Built ${pages.length} pages, ${Object.keys(IMG).length} images, ${Math.round(size(DIST) / 1024)} KB in tccn/site/dist`);
