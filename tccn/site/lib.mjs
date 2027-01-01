// Shared layout and helpers for the TCCN site build.
export const SITE = 'https://thecrossnetwork.co.uk';
export const ORG = 'The Cross Community Network CIC';
export const EMAIL = 'info@thecrossnetwork.co.uk';
export const WHATSAPP = '447863617999';
export const COMPANY_NO = '16834292';
export const SOCIALS = [
  ['Facebook', 'https://www.facebook.com/Thecrosscommunitynetwork'],
  ['Instagram', 'https://www.instagram.com/thecrosscommunitynetwork'],
  ['YouTube', 'https://www.youtube.com/@TheCICInsider'],
  ['TikTok', 'https://www.tiktok.com/@the.cross.network'],
];
// The family of linked sites.
// [name, address, short description, id, icon, coming soon]. The network switch reads the live list (staff edit it on
// the Magpye Map dashboard); this one is used if that can't be reached.
export const NETWORK = [
  ['The Cross Network', SITE, 'Services, community & journal', 'tc', '✚', false],
  ['The Magpye Map', 'https://themagpyemap.co.uk', 'Wigan heritage & side quests', 'mm', '🗺️', false],
  ['VCFSE Wigan Hub', 'https://vcfse.co.uk', 'For community groups', 'vcfse', '🤝', true],
];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wa = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

// ---- images: name -> { w, h } filled in by build.mjs
export const IMG = {};
export function img(name, alt, { cls = '', sizes = '', eager = false } = {}) {
  const m = IMG[name];
  if (!m) throw new Error('Unknown image: ' + name);
  // the small copy is only offered when the page says how wide the picture shows (sizes), so nothing gets blurry
  const set = sizes && m.sm ? ` srcset="/img/${name}-560.webp ${m.sm}w, /img/${name}.webp ${m.w}w"` : '';
  return `<img src="/img/${name}.webp"${set} alt="${esc(alt)}" width="${m.w}" height="${m.h}"${cls ? ` class="${cls}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${sizes ? ` sizes="${sizes}"` : ''}>`;
}

// ---- navigation
export const SERVICES = [
  ['/drone-services', 'Drone & Aerial', 'Roof checks, mapping, heritage & video', 'drone'],
  ['/web-design', 'Web Design', 'Hand-built websites & local SEO', 'web'],
  ['/media', 'Media Production', 'Filming, photography & podcasts', 'media'],
  ['/design-print', 'Design & Print', 'Clothing, totes, signage & branding', 'print'],
  ['/courses', 'Courses & Workshops', 'Creative, heritage & team sessions', 'courses'],
  ['/roots', 'Roots: Family History', 'Surname certificates from £29.99 · tree research soon', 'tree'],
];
const NAV = [
  ['/about', 'About'],
  ['/events', 'Community'],
  ['/journal', 'Journal'],
  ['/questions', 'Q&A'],
];

const ICONS = {
  card: '<path d="M3 6h18v12H3zM3 10h18M7 15h4"/>',
  handshake: '<path d="M2 12l4-4 4 2 3-2 3 1 6 3M2 12l5 5 2-1 2 2 2-1 2 1 3-3M9 14l2 2m1-3 2 2"/>',
  drone: '<path d="M7 7h3m4 0h3M5 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m10 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 12h6v4H9zM12 7v5M9 16l-2 3m8-3 2 3"/>',
  web: '<path d="M3 5h18v13H3zM3 9h18M7 7h.01M10 7h.01M8 13l-2 2 2 2m8-4 2 2-2 2m-3-5-2 6"/>',
  media: '<path d="M3 7h12v10H3zM15 10l6-3v10l-6-3"/>',
  print: '<path d="M7 3h10v5H7zM5 8h14a2 2 0 0 1 2 2v6h-4v5H7v-5H3v-6a2 2 0 0 1 2-2zM9 15h6"/>',
  courses: '<path d="M3 8l9-4 9 4-9 4zM7 10v5c0 1.7 2.2 3 5 3s5-1.3 5-3v-5M21 8v6"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 1 1 12 0c0 5.7-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
  mail: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',
  chat: '<path d="M4 18l1.4-3.6A7.5 7.5 0 1 1 9 18.6z"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  check: '<path d="M5 12l4 4L19 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  share: '<path d="M8 12h.01M16 6h.01M16 18h.01M9 11l6-4m-6 6 6 4"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/>',
  search: '<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
  tree: '<path d="M12 21v-7m0 0-4-3m4 3 4-3M8 11V7m8 4V7M8 7a2 2 0 1 0 0-.01M16 7a2 2 0 1 0 0-.01M12 14a2 2 0 1 0 0-.01"/>',
  spark: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6"/>',
};
export const icon = (n, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

// Which box to tick on the enquiry page, from the page the visitor was reading.
const NEED_FOR = [
  [/^\/(web-design|journal\/(local-seo|website-for))/, 'websites'], [/^\/(drone-services|aerial-photography|journal\/drone)/, 'drone'],
  [/^\/(media|video-production)/, 'media'], [/^\/(design-print|logo-design|t-shirt|flyers|journal\/custom-printed)/, 'apparel'],
  [/^\/(roots|journal\/how-to-trace)/, 'roots'], [/^\/(courses|events)/, 'community'], [/^\/journal\/the-magpye-map/, 'map'],
];
export const needFor = path => (NEED_FOR.find(([re]) => re.test(path)) || [])[1] || '';
export const startUrl = need => '/get-started' + (need ? '?need=' + need : '');
const withNeed = (html, path) => { const n = needFor(path); return n ? html.replaceAll('href="/get-started"', `href="${startUrl(n)}"`) : html; };

function header(path) {
  const cur = p => (path === p || (p !== '/' && path.startsWith(p + '/'))) ? ' aria-current="page"' : '';
  const svcOn = SERVICES.some(s => path.startsWith(s[0]));
  return `<a class="skip" href="#main">Skip to content</a>
<div class="netbar" aria-label="Our linked sites"><div class="wrap">${NETWORK.map(([n, u]) => u === SITE ? `<span class="on">${n}</span>` : `<a href="${u}" rel="noopener">${n}</a>`).join('<span aria-hidden="true">·</span>')}</div></div>
<header class="hd"><div class="wrap hd-in">
<a class="brand" href="/" aria-label="TCCN ${ORG} home">${img('ccn-logo', '', { eager: true })}<span><b>TCCN</b> <small>The Cross Community Network CIC</small></span></a>
<nav class="nav" aria-label="Main">
<div class="dd"><button class="dd-b" aria-expanded="false" aria-controls="dd-svc"${svcOn ? ' data-on' : ''}>Services <span aria-hidden="true">▾</span></button>
<div class="dd-p" id="dd-svc">${SERVICES.map(([u, t, d, i]) => `<a href="${u}"${cur(u)}>${icon(i)}<span><b>${t}</b><small>${d}</small></span></a>`).join('')}</div></div>
${NAV.map(([u, t]) => `<a href="${u}"${cur(u)}>${t}</a>`).join('')}
</nav>
<a class="btn sm hd-cta" href="/get-started">Start a project</a>
<button class="menu-b" aria-label="Open menu" aria-expanded="false" aria-controls="mnav">${icon('menu')}</button>
</div>
<nav class="mnav" id="mnav" aria-label="Mobile" hidden>
<p class="mnav-h">Services</p>${SERVICES.map(([u, t, , i]) => `<a href="${u}"${cur(u)}>${icon(i)} ${t}</a>`).join('')}
<p class="mnav-h">Explore</p>${[['/', 'Home'], ...NAV, ['/growth-hub', 'Growth Hub'], ['/partners', 'Partners'], ['/get-started', 'What do you need?'], ['/contact', 'Contact']].map(([u, t]) => `<a href="${u}"${cur(u)}>${t}</a>`).join('')}
<a class="btn" href="${wa('Hi TCCN, ')}" rel="noopener">${icon('chat')} WhatsApp us</a>
</nav></header>`;
}

function footer() {
  const col = (h, links) => `<div><h2>${h}</h2><ul>${links.map(([u, t]) => `<li><a href="${u}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a></li>`).join('')}</ul></div>`;
  return `<footer class="ft"><div class="wrap">
<section class="ft-nl" aria-labelledby="ftnl"><div><h2 id="ftnl">📬 Stay in the loop</h2><p>Community news, free events, funding tips and offers from TCCN. Plus, if you like, new heritage stories from The Magpye Map.</p></div>
<form class="nl-f" method="post" action="https://themagpyemap.co.uk/api/list/join"><label>Your email<input type="email" name="email" required maxlength="200" autocomplete="email"></label><label>First name (optional)<input name="first" maxlength="60" autocomplete="given-name"></label><div class="nl-ticks"><label><input type="checkbox" name="lists" value="tc" checked> ✚ The Cross Network news and offers</label><label><input type="checkbox" name="lists" value="mm"> 🗺️ Magpye Map heritage stories</label></div><input type="hidden" name="src" value="tccn-footer"><input name="web" class="nl-hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button>Sign me up</button><p class="nl-msg" aria-live="polite"></p><p class="nl-small">Free. No more than one email a week. We email you a link to confirm, and every email has a one-tap way to stop. We never share or sell your email. <a href="/privacy">Privacy</a></p></form></section>
<div class="ft-top">
<div class="ft-brand">${img('ccn-logo', `${ORG} logo`)}<p><b>${ORG}</b><br>Professional services. Community impact. Lasting stories.</p>
<p class="ft-c">${icon('pin')} Wigan, Greater Manchester<br>${icon('mail')} <a href="mailto:${EMAIL}">${EMAIL}</a><br>${icon('chat')} <a href="${wa('Hi TCCN, ')}" rel="noopener">WhatsApp us</a></p></div>
${col('Services', SERVICES.map(s => [s[0], s[1]]))}
${col('Popular in Wigan', [['/web-design', 'Web design Wigan'], ['/logo-design-wigan', 'Logo design & branding'], ['/t-shirt-printing-wigan', 'T-shirt & hoodie printing'], ['/flyers-and-business-cards-wigan', 'Flyers & business cards'], ['/aerial-photography-wigan', 'Aerial photography'], ['/video-production-wigan', 'Video production'], ['/drone-services', 'Drone roof checks']])}
${col('Community', [['/events', 'Events & TechMates'], ['/growth-hub', 'Funding, jobs & volunteering'], ['/vcfse', 'VCFSE support'], ['/partners', 'Partners'], ['/future', 'Where we’re heading'], ['/contact#ideas', 'Suggest an idea'], ['/money', 'Money made simple']])}
${col('Network', NETWORK.map(([n, u]) => [u === SITE ? '/' : u, n]).concat([['/journal', 'Journal'], ['/questions', 'Questions & answers']]))}
</div>
<div class="ft-soc">${SOCIALS.map(([n, u]) => `<a href="${u}" rel="noopener">${n}</a>`).join('')}</div>
<p class="ft-b">© ${new Date().getFullYear()} ${ORG} · Company No. ${COMPANY_NO} · A Community Interest Company: profits are reinvested in our community · <a href="/privacy">Privacy &amp; terms</a> · <a href="/cookies">Cookies</a></p>
</div></footer>`;
}

const ORG_LD = {
  '@context': 'https://schema.org', '@type': ['Organization', 'LocalBusiness'], '@id': SITE + '/#org',
  name: ORG, alternateName: 'TCCN', url: SITE + '/', logo: SITE + '/img/ccn-logo.webp', email: EMAIL,
  telephone: '+' + WHATSAPP, image: SITE + '/img/og-default.webp',
  description: 'A Wigan Community Interest Company offering drone and aerial services, web design, media production, design and print, and courses. Profits are reinvested in community, wellbeing and heritage projects.',
  address: { '@type': 'PostalAddress', addressLocality: 'Wigan', addressRegion: 'Greater Manchester', addressCountry: 'GB' },
  areaServed: ['Wigan', 'Greater Manchester', 'Lancashire', 'Merseyside', 'Cheshire', 'North West England'],
  sameAs: SOCIALS.map(s => s[1]).concat(['https://themagpyemap.co.uk', 'https://vcfse.co.uk']), identifier: COMPANY_NO,
};

export function crumbs(items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['/', 'Home'], ...items].map(([u, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })),
  };
}
export function faqLd(list) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
}
export function faqBlock(list, title = 'Questions & answers', id = 'faq') {
  return `<section class="sec" id="${id}"><div class="wrap narrow"><p class="eyebrow">Q&amp;A</p><h2>${title}</h2>
<div class="faq">${list.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
<p class="more"><a href="/questions">See all our questions &amp; answers ${icon('arrow')}</a></p></div></section>`;
}

const jsonLd = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const TITLE_MAX = 60, DESC_MIN = 70, DESC_MAX = 160;
// Keep search snippets within the lengths Google shows: cut at a full stop where possible.
export function fitDesc(d) {
  let s = String(d || '').replace(/\s+/g, ' ').trim();
  if (s.length > DESC_MAX) {
    const cut = s.slice(0, DESC_MAX - 1), stop = cut.lastIndexOf('. ');
    s = stop >= DESC_MIN ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.(–-]+$/, '') + '…';
  }
  return s;
}

export function page({ path, title, desc, body, ld = [], image = 'og-default', type = 'website', bodyClass = '' }) {
  const url = SITE + path;
  let full = path === '/' || title.length > TITLE_MAX - 13 ? title : `${title} | TCCN Wigan`;
  if (full.length > TITLE_MAX) { const cut = full.slice(0, TITLE_MAX + 1); full = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:&|–-]+$/, ''); }
  desc = fitDesc(desc);
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="${type}"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/img/${image}.webp"><meta property="og:site_name" content="${ORG}"><meta property="og:locale" content="en_GB"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1220"><meta name="geo.region" content="GB-WGN"><meta name="geo.placename" content="Wigan">
<link rel="icon" href="/img/ccn-logo.webp" type="image/webp"><link rel="apple-touch-icon" href="/img/ccn-logo.webp"><link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="TCCN Journal" href="/rss.xml">
<link rel="preload" href="/fonts/PlusJakartaSans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=__V__"><script src="/app.js?v=__V__" defer></script><script src="/chat.js?v=__V__" data-site="tccn" data-api="https://themagpyemap.co.uk/api" defer></script>
${[ORG_LD, ...ld].map(jsonLd).join('\n')}
</head><body${bodyClass ? ` class="${bodyClass}"` : ''}><div class="hold-bar" data-holdbar role="status" hidden><div class="wrap"><b>We’re very busy right now.</b> <span data-holdmsg>New jobs will take a little longer, but please send us a message: we reply to every one as soon as we can.</span> <a href="/contact">Send a message</a></div></div>${withNeed(header(path), path)}<main id="main">${withNeed(body, path)}</main>${footer()}${netSwitch()}${joinDialog()}
<a class="wa-float" href="${wa('Hi TCCN, ')}" rel="noopener" aria-label="Message us on WhatsApp">${icon('chat')}</a>
</body></html>`;
}

// Page hero used by inner pages
export function hero({ eyebrow, h1, lead, ctas = '', image, alt, trail = [], whole = false }) {
  return `<section class="phero"><div class="wrap phero-in">
<div><nav class="bc" aria-label="Breadcrumb"><a href="/">Home</a>${trail.map(([u, t]) => ` <span aria-hidden="true">/</span> ${u ? `<a href="${u}">${t}</a>` : `<span aria-current="page">${t}</span>`}`).join('')}</nav>
<p class="eyebrow">${eyebrow}</p><h1>${h1}</h1><p class="lead">${lead}</p>${ctas ? `<div class="ctas">${ctas}</div>` : ''}</div>
${image ? `<figure class="phero-img">${img(image, alt, { eager: true, cls: whole ? 'whole' : '' })}</figure>` : ''}
</div></section>`;
}

export const btn = (href, text, cls = '') => `<a class="btn ${cls}" href="${href}"${href.startsWith('http') ? ' rel="noopener"' : ''}>${text}</a>`;
export const waBtn = (text, msg, cls = 'ghost') => btn(wa(msg), `${icon('chat')} ${text}`, cls);

// The network switch: a big green button in the middle at the bottom of every page. Signed-up members use it to jump
// between our sites; visitors see the list locked with a "Join free" button. Filled in by app.js.
export function netSwitch() {
  const fb = NETWORK.map(([name, url, about, id, icon, soon]) => ({ id, name, url, about, icon, soon }));
  return `<button class="netsw" type="button" data-netsw aria-haspopup="dialog" aria-label="Switch to another of our sites (members)"><span class="netsw-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5"/></svg></span><span class="netsw-l">Switch</span></button>
<dialog class="netd" data-netd aria-labelledby="netd-h" data-fb="${esc(JSON.stringify(fb))}">
<p class="eyebrow">The Cross Network</p><h2 id="netd-h">Switch site</h2>
<p class="netd-lead" data-netlead></p>
<div class="netl" data-netlist></div>
<button class="btn" type="button" data-netjoin hidden>Join free</button>
<div class="netsi" data-netsi hidden>
<button class="btn ghost" type="button" data-netsi-open>Already a member? Sign in</button>
<form data-netsi-1 novalidate hidden><label>Your email<input name="email" type="email" autocomplete="email" maxlength="200" required></label><p class="note">Codes sometimes land in your Junk or Spam folder.</p><p class="form-err" data-netsi-err hidden></p><button class="btn" value="send">Email me a sign-in code</button></form>
<form data-netsi-2 novalidate hidden><p class="note">If <b data-netsi-email></b> belongs to a member, we’ve sent a 6-digit code to it. <b>It may be in your Junk or Spam folder</b>, so please check there too.</p><label>Your code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><p class="form-err" data-netsi-err hidden></p><button class="btn" value="check">Sign in</button><button class="btn link-btn" type="button" data-netsi-back>Use a different email</button></form>
</div>
<p class="netd-help">Problem signing in to our site? Email us: <a href="mailto:info@thecrossnetwork.co.uk">info@thecrossnetwork.co.uk</a></p>
<button class="join-x" type="button" data-netx aria-label="Close">×</button>
</dialog>`;
}

// Published customer feedback, filled in by app.js from the Magpye Map API. Stays hidden when there is none.
// "Join our network" pop-up, opened by app.js on a visitor's first click. Joining makes a free member of the whole
// network, including The Magpye Map (checked by a 6-digit email code). Skippable: it never blocks the site.
const JOIN_INTERESTS = [['heritage', 'Heritage & history'], ['business', 'Business support'], ['community', 'Community & events'], ['media', 'Media, web & print'], ['roots', 'Roots: family history'], ['volunteering', 'Volunteering']];
export function joinDialog() {
  return `<dialog class="join" data-join aria-labelledby="join-h">
<form class="join-step" data-join-1 novalidate>
<p class="eyebrow">Free to join</p><h2 id="join-h">Join The Cross Network</h2>
<p class="join-lead">You’re not just leaving an email address. You’re joining our network of <b>heritage, business support, community and more</b>, run by The Cross Community Network CIC in Wigan.</p>
<ul class="join-perks">
<li>${icon('pin')}<span><b>The Magpye Map membership included.</b> You’re added automatically to <a href="https://themagpyemap.co.uk" target="_blank" rel="noopener">TheMagpyeMap.co.uk</a>: explore Wigan’s heritage, collect points and enter competitions.</span></li>
<li>${icon('handshake')}<span><b>Business support</b>, partners and opportunities across our network.</span></li>
<li>${icon('heart')}<span><b>Community news</b>, events and first word on new projects like Roots family history.</span></li>
</ul>
<fieldset class="join-int"><legend>What interests you? <small>(optional)</small></legend>${JOIN_INTERESTS.map(([v, l]) => `<label><input type="checkbox" name="interests" value="${v}"><span>${l}</span></label>`).join('')}</fieldset>
<div class="join-two"><label>First name<input name="first" autocomplete="given-name" maxlength="60" required></label><label>Surname<input name="last" autocomplete="family-name" maxlength="60" required></label></div>
<label>Email<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
<div class="join-call"><label class="tick"><input type="checkbox" name="callme" data-join-callme> I’d like a call back</label><p class="note">We mostly reply by email, but we’re happy to ring you if you’d prefer.</p><label data-join-phone hidden>Phone number<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"></label></div>
<label class="tick"><input type="checkbox" name="age16"> I’m 16 or over</label>
<label class="tick"><input type="checkbox" name="agree"> I agree to the <a href="/privacy" target="_blank">privacy policy</a></label>
<label class="tick"><input type="checkbox" name="mkt"> Send me news and offers from the network (stop any time)</label>
<p class="form-err" data-join-err hidden></p>
<div class="ctas"><button class="btn" value="join">Join free</button><button class="btn link-btn" type="button" data-join-skip>Not now, continue</button></div>
</form>
<form class="join-step" data-join-2 novalidate hidden>
<p class="eyebrow">Nearly there</p><h2>Check your email</h2>
<p>We’ve sent a 6-digit code to <b data-join-email></b>. Type it here to finish joining.</p>
<label>Your code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label>
<p class="form-err" data-join-err hidden></p>
<div class="ctas"><button class="btn" value="verify">Finish joining</button><button class="btn ghost" type="button" data-join-back>Use a different email</button></div>
<p class="note">Can’t see it? Check your junk folder. <button class="link-btn" type="button" data-join-skip>Not now, continue</button></p>
</form>
<div class="join-step" data-join-3 hidden>
<p class="eyebrow">Welcome</p><h2 data-join-welcome>Welcome to the network!</h2>
<p>You’re now a member of The Cross Network, including <b>The Magpye Map</b>. Sign in there any time with the same email address.</p>
<p class="join-called" data-join-called hidden></p>
<div class="ctas"><button class="btn" type="button" data-join-done>Continue</button><a class="btn ghost" href="https://themagpyemap.co.uk" target="_blank" rel="noopener">Open The Magpye Map</a></div>
</div>
<button class="join-x" type="button" data-join-skip aria-label="Close">×</button>
</dialog>`;
}

export const reviewsBlock = (h = 'What our customers say') => `<section class="sec alt" data-reviews hidden><div class="wrap"><p class="eyebrow">Customer feedback</p><h2>${h}</h2><div class="reviews" data-reviewlist></div></div></section>`;

// Sends TCCN readers on to The Magpye Map, from pages where heritage or days out are already the subject.
export function mapBand(h = 'Explore Wigan’s heritage for free', p = 'The Magpye Map is our free map of historic places, stories and legends across Wigan and the North West.') {
  return `<section class="sec map-band"><div class="wrap split"><div><p class="eyebrow">The Magpye Map</p><h2>${h}</h2><p>${p}</p><div class="ctas">${btn('https://themagpyemap.co.uk/', 'Open the map')}${btn('https://themagpyemap.co.uk/stories/', 'Read the stories', 'ghost')}</div></div><figure class="pic map-pic">${img('maggie', 'Maggie the Magpye, mascot of The Magpye Map')}</figure></div></section>`;
}

export function ctaBand(h = 'Got a project in mind?', p = 'Tell us what you need. A real person replies, usually within one working day.') {
  return `<section class="band"><div class="wrap band-in"><div><h2>${h}</h2><p>${p}</p></div><div class="ctas">${btn('/get-started', 'Start a project')}${waBtn('WhatsApp us', 'Hi TCCN, I have a project I’d like to talk about.', 'light')}</div></div></section>`;
}

// ---- tiny markdown (headings, lists, bold, italics, links, paragraphs)
export function md(src) {
  const inline = s => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g, (m, t, u) => `<a href="${u}"${u.startsWith('/') ? '' : ' rel="noopener"'}>${t}</a>`)
    .replace(/(^|[\s(])(info@thecrossnetwork\.com)/g, '$1<a href="mailto:$2">$2</a>')
    .replace(/\b(contact page)\b/g, '<a href="/contact">$1</a>')
    .replace(/\b(Drone &amp; Aerial Services page)\b/g, '<a href="/drone-services">$1</a>');
  const out = []; let list = null; const toc = [];
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of src.split('\n')) {
    const l = raw.trimEnd();
    let m;
    if (!l.trim()) { close(); continue; }
    if ((m = l.match(/^(#{2,3}) (.+)$/))) {
      close(); const lv = m[1].length, id = m[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (lv === 2) toc.push([id, m[2]]);
      out.push(`<h${lv} id="${id}">${inline(m[2])}</h${lv}>`); continue;
    }
    if ((m = l.match(/^(?:- |\* )(.+)$/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    if ((m = l.match(/^\d+\. (.+)$/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    close(); out.push(`<p>${inline(l)}</p>`);
  }
  close();
  return { html: out.join('\n'), toc };
}
