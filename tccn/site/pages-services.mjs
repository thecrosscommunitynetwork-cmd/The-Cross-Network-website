// Service pages: drone, web design, media, design & print, courses.
import { esc, icon, img, hero, btn, waBtn, ctaBand, faqBlock, faqLd, crumbs, EMAIL } from './lib.mjs';

const card = (h, p, list = [], note = '') => `<article class="card"><h3>${h}</h3><p>${p}</p>${list.length ? `<ul class="ticks">${list.map(x => `<li>${icon('check')}${x}</li>`).join('')}</ul>` : ''}${note ? `<p class="note">${note}</p>` : ''}</article>`;
const quick = (h, p) => `<section class="sec alt"><div class="wrap narrow"><p class="eyebrow">In short</p><h2>${h}</h2><p class="lead">${p}</p></div></section>`;
const impact = (h, p, link = ['/about', 'See where the money goes']) => `<section class="sec"><div class="wrap split"><div><p class="eyebrow">Community impact</p><h2>${h}</h2><p>${p}</p>${btn(link[0], link[1], 'ghost')}</div>
<ul class="stack">${['Digital skills & TechMates sessions', 'SEND, carer & wellbeing projects', 'Veteran and mental health support', 'Wigan heritage recording'].map(x => `<li>${icon('heart')}${x}</li>`).join('')}</ul></div></section>`;

// ---------------- Drone
export const DRONE_PRICES = {
  offer: { title: 'Terraced roof check', price: 99, was: 129, badge: 'Christmas & New Year sale' },
  core: [['Semi-detached property', 175], ['Detached / large property', 220], ['Land surveys', 349]],
  commercial: [['Commercial roof inspection imagery', 295, ''], ['Industrial property documentation', 395, ''], ['Small-site mapping', 450, ''], ['Medium-site mapping', 750, ''], ['Large-site mapping', 1250, ''], ['3D photogrammetry modelling', 450, ''], ['Heritage documentation', 350, ''], ['Construction progress monitoring', 250, 'per visit']],
  repeat: [['Construction progress monitoring', 'From £450', 'per month', 'Starting package with two scheduled visits, aerial photographs and progress comparison.'], ['Heritage preservation contracts', '£500–£1,500', 'per project', 'Historic buildings, industrial remains, churches, mills and archaeological documentation.'], ['Landowner mapping agreements', '£350–£750', 'per visit', 'Repeat mapping, land documentation and visual change monitoring.']],
};
const gbp = n => '£' + n.toLocaleString('en-GB');

function estimator() {
  const opts = [['terraced', 'Terraced house roof check', DRONE_PRICES.offer.price], ...DRONE_PRICES.core.map(([t, p]) => [t.toLowerCase().replace(/[^a-z]+/g, '-'), t, p]), ...DRONE_PRICES.commercial.map(([t, p, c]) => [t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), t + (c ? ` (${c})` : ''), p])];
  return `<section class="sec alt" id="estimate"><div class="wrap split">
<div><p class="eyebrow">Price guide</p><h2>Work out a starting price</h2><p>Pick the job and how far it is from Wigan. You’ll see the starting price straight away, and you can send the details to us on WhatsApp in one tap.</p>
<p class="note">Starting prices only. Your final price depends on the site, access, visits and deliverables, and is confirmed in your quote before any work begins.</p></div>
<form class="est" data-est novalidate>
<label>What do you need?<select name="job">${opts.map(([v, t, p]) => `<option value="${v}" data-p="${p}">${esc(t)}</option>`).join('')}</select></label>
<label>Roughly how far from Wigan town centre?<select name="miles"><option value="0">Within 10 miles (travel included)</option><option value="1">More than 10 miles</option></select></label>
<label>Postcode or area (optional)<input name="where" autocomplete="postal-code" maxlength="40" placeholder="e.g. WN1 or Leigh"></label>
<output class="est-out" aria-live="polite"><span>Starting from</span><b data-est-price>£99</b><small data-est-note>Travel within 10 miles of Wigan is included.</small></output>
<button class="btn" type="submit">${icon('chat')} Send this to us on WhatsApp</button>
</form></div></section>`;
}

export function dronePage(faqs) {
  const P = DRONE_PRICES;
  const body = hero({
    eyebrow: 'Drone & aerial services', trail: [[null, 'Drone Services']],
    h1: 'Drone & aerial services across Wigan & the North West',
    lead: 'Aerial photography, video, roof checks, mapping and heritage documentation for homes, land, businesses and community projects. Flown responsibly from our base in Wigan.',
    ctas: btn('#estimate', 'Get a starting price') + waBtn('Book on WhatsApp', 'Hi TCCN, I’d like to book some drone work.'),
    image: 'drone-aerial', alt: 'Aerial drone photograph of land near Wigan, Greater Manchester',
  }) + `
<section class="trust"><div class="wrap">${['Flown responsibly, within CAA rules', 'Insured for commercial work', 'Quick, clear replies', 'A Community Interest Company'].map(t => `<span>${icon('shield')}${t}</span>`).join('')}</div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">What we do</p><h2>Aerial work for property, land, heritage and projects</h2>
<div class="grid3">
${card('Roof inspections & visual assessments', 'A clear view of roofs and hard-to-reach areas, with no scaffolding or cherry picker needed.', ['Roof condition checks', 'Gutters, rooflines and chimneys', 'Before and after work photos'], 'These are visual aerial assessments. They don’t replace a structural, engineering or specialist inspection where one is needed.')}
${card('Aerial photography', 'Properties, businesses, land, events and community projects, from angles you can’t get on the ground.', ['Property & business imagery', 'Land and landscapes', 'Events and promotional material'])}
${card('Aerial videography', 'Drone video made to look good, not just to prove we flew.', ['Promotional campaigns', 'Property marketing', 'Social and digital content'])}
${card('Heritage documentation', 'A visual record of historic buildings, monuments, industrial heritage and landscapes for research, education and the future.', ['Historic buildings & monuments', 'Industrial heritage', 'Sites of local importance'])}
${card('Archaeology & landscape', 'Imagery that supports archaeological projects, landscape features and site records.', ['Site documentation', 'Research imagery', 'Project monitoring'], 'Drone imagery supports archaeological work. On its own it isn’t an authoritative archaeological assessment.')}
${card('Woodland, land & construction', 'Visual survey imagery of woodland, fields, estates and building sites, including change over time.', ['Estates and large land parcels', 'Construction progress', 'Before and after records'], 'This is visual survey imagery, not a certified or statutory survey.')}
</div></div></section>
<section class="sec alt" id="prices"><div class="wrap"><p class="eyebrow">Prices</p><h2>Clear starting prices</h2>
<div class="prices">
<article class="price hot"><p class="tag">${P.offer.badge}</p><h3>${P.offer.title}</h3><p class="amt"><b>${gbp(P.offer.price)}</b> <s>${gbp(P.offer.was)}</s></p><p>Clear aerial photos of your roof, chimney, gutters and slates to show your roofer, landlord or insurer.</p>${waBtn('Book on WhatsApp', 'Hi TCCN, I’d like to book the terraced roof check.', '')}</article>
${P.core.map(([t, p]) => `<article class="price"><h3>${t}</h3><p class="amt"><small>From</small> <b>${gbp(p)}</b></p></article>`).join('')}
</div>
<div class="tables">
<div><h3>Commercial & specialist</h3><table class="pt"><tbody>${P.commercial.map(([t, p, c]) => `<tr><th scope="row">${t}</th><td>From ${gbp(p)}${c ? ` ${c}` : ''}</td></tr>`).join('')}</tbody></table></div>
<div><h3>Repeat work & agreements</h3><table class="pt"><tbody>${P.repeat.map(([t, p, c, d]) => `<tr><th scope="row">${t}<small>${d}</small></th><td>${p} ${c}</td></tr>`).join('')}</tbody></table></div>
</div>
<p class="note">Travel up to 10 miles from Wigan is included. Further afield costs extra, so ask when booking. We also take on filming, photography, editing and hyperlapse work. Infrared services are coming later.</p>
</div></section>
${estimator()}
<section class="sec"><div class="wrap"><p class="eyebrow">Why aerial imaging?</p><h2>A camera where a ladder can’t go</h2>
<div class="grid3 mini">${[['Access difficult areas', 'Roofs, towers, steep land and awkward corners, viewed safely.'], ['A different perspective', 'Context and scale you can’t get from the ground.'], ['Detailed documentation', 'High-resolution stills and video to file, share and revisit.'], ['Efficient coverage', 'Large sites covered quickly in a single visit.'], ['Before-and-after records', 'Repeat flights to compare across weeks, months or seasons.'], ['Material that lands', 'Strong enough for reports, websites, funding bids and socials.']].map(([h, p]) => `<div><h3>${icon('spark')}${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
<section class="sec alt"><div class="wrap"><p class="eyebrow">Our aerial work</p><h2>Our own imagery, never stock</h2>
<div class="gallery" data-gallery>${[['drone-aerial', 'Aerial photography over land near Wigan'], ['drone-rooftop', 'Drone view of a residential roof in Wigan'], ['drone-pilot', 'Drone pilot preparing a flight in Greater Manchester'], ['site-sketch-1', 'Aerial line drawing site study'], ['site-sketch-2', 'Aerial line drawing site study'], ['site-sketch-3', 'Aerial line drawing site study']].map(([n, a]) => `<button type="button" class="g-it" data-full="/img/${n}.webp" aria-label="View larger: ${esc(a)}">${img(n, a)}</button>`).join('')}</div>
<p class="note">Site planning: we turn drone captures into clean line studies for sketching out land use, access routes and building placement.</p></div></section>
<section class="sec"><div class="wrap split"><div><p class="eyebrow">Coverage</p><h2>Based in Wigan. Working across the North West.</h2><p>We fly regularly around Wigan and travel across Greater Manchester, Lancashire, Merseyside and Cheshire for the right project. Tell us where you are and we’ll be straight with you about whether it works.</p>
<p><b>Who we help:</b> homeowners, landowners, businesses, property professionals, construction companies, heritage organisations, archaeological projects, community groups, charities, event organisers, estate managers, developers and marketing teams.</p></div>
<ul class="stack">${['Drone operations follow aviation rules and airspace restrictions', 'Every location is checked before we commit', 'Weather can affect when, and whether, we fly', 'If you need a qualified surveyor or engineer, we’ll say so'].map(x => `<li>${icon('check')}${x}</li>`).join('')}</ul></div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">Looking for something specific?</p><div class="chips"><a class="btn ghost sm" href="/aerial-photography-wigan">Aerial photography & drone video</a></div></div></section>
${faqBlock(faqs, 'Drone services: questions & answers')}
${ctaBand('Have a project that could use aerial imagery?', 'Roof checks, land, heritage sites, photography or video: tell us what you need.')}`;
  return {
    path: '/drone-services', title: 'Drone & Aerial Services in Wigan', image: 'drone-aerial',
    desc: 'Drone roof checks from £99, aerial photography, video, mapping and heritage documentation across Wigan, Greater Manchester and the North West. A Wigan Community Interest Company.',
    body, ld: [faqLd(faqs), crumbs([['/drone-services', 'Drone Services']]), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Drone and aerial photography services', provider: { '@id': 'https://thecrossnetwork.co.uk/#org' }, areaServed: 'North West England', offers: { '@type': 'Offer', price: String(P.offer.price), priceCurrency: 'GBP', description: P.offer.title } }],
  };
}

// ---------------- Web design
export function webPage(faqs) {
  const body = hero({
    eyebrow: 'Web & digital', trail: [[null, 'Web Design']], h1: 'Bespoke web design in Wigan',
    lead: 'Hand-built websites, local SEO and branding for businesses, charities and community groups across Wigan and the North West, built by a Community Interest Company.',
    ctas: btn('/get-started?need=websites', 'Get a website quote') + waBtn('WhatsApp us', 'Hi TCCN, I’d like a quote for a website.'),
    image: 'services-design', alt: 'Bespoke web design and brand artwork being produced in Wigan',
  }) + `
<section class="sec"><div class="wrap"><p class="eyebrow">What we build</p><h2>We start with a conversation, not a template</h2><p class="lead">You get a site that loads fast, reads well on a phone and is set up to be found by people searching in Wigan.</p>
<div class="grid3">
${card('Bespoke design & build', 'Hand-built around your business, not a drag-and-drop template with your logo dropped in. Fast, accessible and easy to update.')}
${card('Local SEO for Wigan', 'Structured data, clean page titles, service-area pages and Google Business Profile setup so people nearby actually find you.')}
${card('Mobile-first & accessible', 'Most visitors are on a phone. Every build is responsive, keyboard-friendly and checked for contrast and readability.')}
${card('Shops, bookings & forms', 'Take payments, bookings, enquiries and newsletter sign-ups, connected to the tools you already use.')}
${card('Branding & digital media', 'Logos, brand kits, social templates, photography and video to match the site, all made in-house in Wigan.')}
${card('Hosting, care & updates', 'Hosting, backups, security updates and content changes, with a real person to talk to when something needs doing.')}
</div></div></section>
<section class="sec alt" id="get-found"><div class="wrap"><div class="plan rec demo-card" data-c="c2"><p class="rbadge">📍 Get Found in Wigan</p><h2>A website, a drone shot and a place on the map</h2><p class="lead">Our Business website (from £499) for Wigan community groups, heritage places and local firms, plus three extras you won't usually get with a website:</p><ul class="pl"><li><b>A free story and pin on <a href="https://themagpyemap.co.uk">The Magpye Map</a></b>, linking straight to your new website</li><li><b>One drone photo of your building or area</b>, where it is legal and safe to fly</li><li><b>We change the design until you are happy</b> before it goes live, and you only pay the second half then</li><li>Optional: posts that go out on your social media automatically (£995 set-up, £39 a month)</li></ul><p>We are a Community Interest Company, so our profits go back into local projects. We take on 4 to 6 new website clients a month, so every one gets proper attention.</p><p><a class="btn" href="/get-started?need=websites">Ask about Get Found in Wigan →</a></p></div></div></section>
<section class="sec funk" id="prices"><div class="wrap"><p class="eyebrow">Prices</p><h2>Website packages</h2><p class="lead">Starting prices. You get a written quote before any work starts, so you know exactly what you are paying.</p><div class="plans p3"><article class="plan" data-c="c1"><h3>Starter</h3><p class="amt"><small>From</small> <b>£299</b></p><p class="sub">For sole traders and small community organisations.</p></article><article class="plan rec" data-c="c2"><p class="rbadge">★ Recommended</p><h3>Business</h3><p class="amt"><small>From</small> <b>£499</b></p><p class="sub">A professional online presence for growing businesses.</p></article><article class="plan" data-c="c3"><h3>Premium</h3><p class="amt"><small>From</small> <b>£749+</b></p><p class="sub">More advanced features and bespoke requirements.</p></article></div><h2 class="mt40">Online shops</h2><p class="lead">Sell online with a shop built around your products.</p><div class="plans p4"><article class="plan" data-c="c1"><h3>Starter online shop</h3><p class="amt"><small>From</small> <b>£1,499</b></p><p class="sub">Up to 25 products</p><ul class="pl"><li>Professional design</li><li>Payments, basket and checkout</li><li>Delivery set-up</li><li>Basic SEO set-up</li></ul></article><article class="plan rec" data-c="c2"><p class="rbadge">★ Recommended</p><h3>Business online shop</h3><p class="amt"><small>From</small> <b>£2,499</b></p><p class="sub">Up to 50 products</p><ul class="pl"><li>Bespoke design</li><li>Categories and variations (size, colour)</li><li>Stock management</li><li>SEO and analytics</li><li>Order emails to customers</li></ul></article><article class="plan" data-c="c3"><h3>Professional e-commerce</h3><p class="amt"><small>From</small> <b>£3,499</b></p><p class="sub">Up to 100 products</p><ul class="pl"><li>Fully bespoke design</li><li>Advanced product variations</li><li>Discount codes and stock control</li><li>Payment and shipping set-up</li><li>Testing and launch</li></ul></article><article class="plan" data-c="c4"><h3>Advanced e-commerce</h3><p class="amt"><small>From</small> <b>£4,999+</b></p><p class="sub">Larger or more complex projects</p><ul class="pl"><li>Larger catalogues</li><li>Links to other systems</li><li>Order automation</li><li>Bespoke features, priced after a chat</li></ul></article></div><h2 class="mt40">Product photography</h2><div class="plans p3"><article class="plan" data-c="c1"><h3>Up to 25 products</h3><p class="amt"><b>£250</b></p><p class="sub">Straightforward product shots</p></article><article class="plan" data-c="c2"><h3>Up to 50 products</h3><p class="amt"><b>£450</b></p><p class="sub">Straightforward product shots</p></article><article class="plan" data-c="c3"><h3>Up to 100 products</h3><p class="amt"><b>£750</b></p><p class="sub">Straightforward product shots</p></article></div><p class="mut mt18">Shot at one agreed place. Travel, styling or extra shoots are quoted separately.</p><h2 class="mt40">Ongoing support</h2><div class="plans p3"><article class="plan" data-c="c1"><h3>Website Care</h3><p class="amt"><b>£35</b></p><p class="sub">a month</p></article><article class="plan" data-c="c2"><h3>Business Support</h3><p class="amt"><b>£65</b></p><p class="sub">a month</p></article><article class="plan" data-c="c3"><h3>Premium Support</h3><p class="amt"><b>£95</b></p><p class="sub">a month</p></article></div><p class="mut mt18">Each plan has a set amount of updates and help, agreed with you in writing. Hosting, domain name, payment-processing fees and any paid add-ons are shown separately on your quote.</p><h2 class="mt40" id="extras">Extras and add-ons</h2><p class="eyebrow mt18">Automated social media publishing</p><p class="lead">Your website content turned into social media posts and published for you, on a schedule.</p><div class="plans p3"><article class="plan" data-c="c1"><h3>Automated Publishing</h3><p class="amt"><b>£995</b> <small>set-up</small></p><p class="amt2"><b>£39</b> a month</p><ul class="pl"><li>1 social media platform</li><li>Up to 8 posts a month</li><li>AI-assisted captions and hashtags</li><li>A standard branded post template</li><li>Posts made from your approved website content</li><li>A simple log of what was posted</li></ul></article><article class="plan" data-c="c2"><h3>Smart Social Publishing</h3><p class="amt"><b>£1,495</b> <small>set-up</small></p><p class="amt2"><b>£79</b> a month</p><ul class="pl"><li>Up to 3 social media platforms</li><li>Up to 16 posts a month in total</li><li>AI-assisted captions and hashtags</li><li>Branded picture templates</li><li>Scheduled posting</li><li>Option to approve posts first</li><li>Checks that posts went out</li></ul></article><article class="plan" data-c="c3"><h3>Advanced Content Automation</h3><p class="amt"><b>From £2,495</b> <small>set-up</small></p><p class="amt2"><b>From £149</b> a month</p><ul class="pl"><li>Up to 5 social media platforms</li><li>Up to 30 posts a month in total</li><li>Automation built around your business</li><li>Several branded templates</li><li>Advanced scheduling and approval</li><li>A monthly performance report</li><li>Links to other tools where possible</li></ul></article></div><p class="mut mt18">Post allowances are the total number of posts across all your platforms, not per platform. One post shared to three platforms counts as three posts.</p><details class="terms mt18"><summary>Good to know about social publishing</summary><ul class="pl"><li>Monthly allowances do not roll over.</li><li>Extra posts are quoted separately.</li><li>You supply accurate website content and approved pictures, unless we agree otherwise.</li><li>AI-written content is checked and must suit each platform.</li><li>We watch for posts that fail to publish, but platform outages and platform rule changes are outside our control.</li><li>Paid adverts, running your community, and replying to comments and messages are not included.</li><li>Third-party software and premium AI costs are either included in an agreed allowance or charged separately.</li><li>Extra development and links to other tools are quoted separately.</li></ul></details></div></section>
<section class="sec alt" id="example"><div class="wrap"><div class="plan rec demo-card" data-c="c2"><p class="rbadge">🛍️ Try it yourself</p><h2>See an example online shop</h2><p class="lead">Bramble &amp; Barm is a made-up Wigan deli we built to show what your shop could do. Browse the products, filter and search, add things to the basket, choose collection or delivery and go through to checkout. Nothing is sold and no payment is taken.</p><p><a class="btn" href="https://example-shop.wigan-side-quest.pages.dev" target="_blank" rel="noopener">Open the example shop ↗</a></p></div></div></section>
<section class="sec" id="payment"><div class="wrap"><p class="eyebrow">Paying for your website</p><h2>Simple, staged payments</h2><div class="plans p2"><article class="plan" data-c="c2"><h3>Websites £299 to £749 (Starter, Business and Premium)</h3><ol class="pay"><li><b>50%</b> deposit when you book</li><li><b>50%</b> when it is finished, before it goes live</li></ol></article><article class="plan" data-c="c3"><h3>Projects from £799</h3><ol class="pay"><li><b>50%</b> deposit when you book</li><li><b>25%</b> at an agreed stage during the build</li><li><b>25%</b> when it is finished, before it goes live</li></ol></article></div><div class="plan checkit mt28" data-c="c4"><h3>✅ You check everything before it goes live</h3><p>When your website is finished, we ask you to try every part of it: pages, links, forms, bookings, payments and emails. It only goes live once you are happy it all works.</p></div><div class="plans p2 mt28"><article class="plan" data-c="c1"><h3>💬 Need a different way to pay?</h3><p>Other payment plans may be available. If these don’t suit you, just ask and we will try our best to find something that works for you.</p><p><a class="link" href="/get-started?need=websites">Ask about payment options →</a></p></article><article class="plan rec" data-c="c2"><p class="rbadge">💷 Save £££</p><h3>Got a quote from someone else?</h3><p>Send it to us. We will look at it and do our best to beat it, so you save money.</p><p><a class="link" href="/get-started?need=websites">Send us your quote →</a></p></article></div><details class="terms mt28"><summary>Read our payment and service terms</summary><h3>1. Payments</h3><p>Websites from £299 to £749 (Starter, Business and Premium): 50% deposit when you book, and the remaining 50% on completion, before the website goes live. Projects from £799 upwards: 50% deposit when you book, 25% at the agreed development milestone, and the final 25% on completion, before the website goes live. Work starts once the deposit has been received.</p><h3>2. Monthly website packages</h3><p>If you agree a monthly package when you book, the agreed monthly price stays fixed for the length of the agreed service. The package and what it includes are confirmed in writing before work starts. Anything outside the agreed package may cost extra.</p><h3>3. Updating your own website</h3><p>We can build your website so you can update your own text, pictures, services and other agreed information without asking us. How much you can change depends on the platform, the features and what you need. Websites that need more advanced editing or bespoke features may be priced differently.</p><h3>4. Extra work</h3><p>Any work outside the original agreed plan is discussed and quoted separately before we do it. All prices, payment stages and ongoing services are confirmed in writing before the project begins.</p></details></div></section>
<section class="sec alt"><div class="wrap"><p class="eyebrow">How it works</p><h2>From first chat to launch</h2>
<ol class="steps">${[['Chat', 'We talk through what you need, who it’s for and what you want people to do.'], ['Written quote', 'A clear price in writing before any work starts. 50% deposit to book.'], ['Design & build', 'Usually 3–5 weeks for a brochure site. You see progress as we go.'], ['You check it', 'You try every page, form and button. We fix anything before launch.'], ['Pay & launch', 'Pay the balance, we go live, set up search tools and stay on hand.']].map(([h, p], i) => `<li><span>${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div></section>
${impact('Your website helps fund local projects', 'TCCN is a Community Interest Company with an asset lock, so the surplus from every website is reinvested locally: digital skills sessions, SEND and youth workshops, mental health and veteran support, and heritage projects across the Wigan borough.')}
${quick('Web design in Wigan: the quick answer', 'TCCN (The Cross Community Network CIC) designs and builds bespoke websites for businesses, charities and community groups in Wigan, Greater Manchester and the North West. Services include custom design and build, mobile-first layouts, local SEO, branding, e-commerce and booking, plus hosting and care.')}
${faqBlock(faqs, 'Web design: questions & answers')}
${ctaBand('Tell us about your website', 'We’ll reply with a fixed quote. Free, with no obligation.')}`;
  return { path: '/web-design', title: 'Web Design Wigan: Websites from £299', image: 'services-design', desc: 'Websites from £299 and online shops from £1,499 for Wigan businesses, charities and community groups. Fast, mobile-first, local SEO, written quote first. Built by a Wigan CIC.', body, ld: [faqLd(faqs), crumbs([['/web-design', 'Web Design']]), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Web design', provider: { '@id': 'https://thecrossnetwork.co.uk/#org' }, offers: { '@type': 'AggregateOffer', priceCurrency: 'GBP', lowPrice: 299, highPrice: 4999 }, areaServed: ['Wigan', 'Greater Manchester', 'North West England'] }] };
}

// ---------------- Media
// Our films. Facebook won't reliably play its videos on other websites, so each film either plays from
// YouTube (set yt: the id from youtube.com/watch?v=<id>) or, until it's on YouTube, opens on Facebook (fb).
// Nothing loads from YouTube until the visitor presses play (app.js), so no cookies are set by opening the page.
const MEDIA_VIDEOS = [
  { fb: '', yt: 'HuDkEFwo0aY', w: 1920, h: 1080, thumb: 'pretoria-pit-thumb', title: 'Pretoria Pit: 344 lives, never forgotten', len: '12 min 50',
    note: 'Our tribute to the 344 men and boys who died in the Pretoria Pit explosion on 21 December 1910.',
    date: '2026-12-21', dur: 'PT12M50S', place: 'Pretoria Pit, Westhoughton',
    about: 'A tribute film by The Cross Community Network CIC to the 344 men and boys who died in the Pretoria Pit explosion near Westhoughton on 21 December 1910.',
    tags: ['Pretoria Pit', 'Pretoria Pit disaster', '1910', 'Westhoughton', 'Wigan', 'mining heritage', 'Lancashire history'] },
  // Added by Steve, 1 Jan 2027: second in "Films we've made", same size as the one above. Facts from the film's own YouTube page.
  { fb: '', yt: '7aO6xffnEEo', ytImg: 'maxresdefault', w: 1920, h: 1080, title: 'Devil’s Tunnel, Lower Ince: from neglected subway to community mural', len: '7 min 2',
    note: 'Carina Kenyon talks to Stella Blackledge of Ataraxia for All CIC about how the community cleaned up Devil’s Tunnel and filled it with murals.',
    date: '2026-12-31', dur: 'PT7M2S', place: 'Devil’s Tunnel, Lower Ince, Wigan',
    about: 'Devil’s Tunnel in Lower Ince, Wigan was dark and neglected until the local community cleaned it up and filled it with colourful murals. Carina Kenyon from The Cross Community Network CIC talks to Stella Blackledge from Ataraxia for All CIC about the tunnel’s history, local memories, the artists involved and the hope for lighting. Filmed by The Cross Community Network CIC.',
    tags: ['Devil’s Tunnel', 'Lower Ince', 'Wigan', 'community mural', 'street art', 'Ataraxia for All', 'Westwood', 'Wigan history'] },
  { hidden: true, fb: '4144769732486466', yt: '', w: 1080, h: 1920, title: 'Devil’s Tunnel, Lower Ince: community in action', len: '1 min 51',
    note: 'A community clean-up day at Devil’s Tunnel, Lower Ince.',
    date: '2026-11-29', dur: 'PT1M51S', place: 'Devil’s Tunnel, Lower Ince, Wigan',
    about: 'Volunteers and local businesses clean up Devil’s Tunnel in Lower Ince, Wigan, with support from funders including Wigan Council’s Brighter Borough. Filmed and edited by The Cross Community Network CIC.',
    tags: ['Devil’s Tunnel', 'Lower Ince', 'Wigan', 'community clean-up', 'volunteering', 'Brighter Borough'] },
];
// Search details (schema.org VideoObject) for each video, so Google can show it in video results.
const SITE_URL = 'https://thecrossnetwork.co.uk';
const fbUrl = v => 'https://www.facebook.com/reel/' + v.fb + '/';
const videoLd = v => ({ '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.about || v.note,
  thumbnailUrl: [v.thumb ? SITE_URL + '/img/' + v.thumb + '.webp' : v.yt ? 'https://i.ytimg.com/vi/' + v.yt + '/' + (v.ytImg || 'hqdefault') + '.jpg' : SITE_URL + '/img/hero.webp'], uploadDate: v.date + 'T12:00:00+00:00', duration: v.dur,
  ...(v.yt ? { embedUrl: 'https://www.youtube-nocookie.com/embed/' + v.yt } : {}),
  url: SITE_URL + '/media#video-' + (v.yt || v.fb), inLanguage: 'en-GB', keywords: (v.tags || []).join(', '),
  contentLocation: v.place ? { '@type': 'Place', name: v.place } : undefined,
  publisher: { '@id': SITE_URL + '/#org' }, creator: { '@id': SITE_URL + '/#org' } });
const VRATIO = { '824x720': 'r-824-720', '1080x1920': 'r-9-16', '1920x1080': 'r-16-9' };
const fbVideo = v => {
  const cls = 'fbv-box ' + (VRATIO[v.w + 'x' + v.h] || 'r-16-9'), inner = `<span class="fbv-icon" aria-hidden="true">▶</span><span class="fbv-t">${v.title}</span>`;
  const play = v.yt
    ? `<button type="button" class="fbv-play has-thumb" data-ytv="${v.yt}" aria-label="Play video: ${v.title}">${v.thumb ? img(v.thumb, '', { cls: 'fbv-thumb' }) : `<img class="fbv-thumb" src="https://i.ytimg.com/vi/${v.yt}/${v.ytImg || 'hqdefault'}.jpg" alt="" loading="lazy" width="${v.ytImg === 'maxresdefault' ? 1280 : 480}" height="${v.ytImg === 'maxresdefault' ? 720 : 360}">`}<span class="fbv-icon" aria-hidden="true">▶</span></button>`
    : `<a class="fbv-play" href="${fbUrl(v)}" target="_blank" rel="noopener" aria-label="Watch on Facebook: ${v.title}">${inner}<span class="fbv-n">${v.len} · Opens on Facebook</span></a>`;
  return `<figure class="fbv${v.h > v.w ? ' fbv-tall' : ''}" id="video-${v.yt || v.fb}"><div class="${cls}">${play}</div>
<figcaption>${v.yt ? `To watch on YouTube, <a href="https://www.youtube.com/watch?v=${v.yt}" rel="noopener" target="_blank" aria-label="Watch ${v.title} on YouTube">press here</a>` : `To watch on Facebook, <a href="${fbUrl(v)}" rel="noopener" target="_blank" aria-label="Watch ${v.title} on Facebook">press here</a>`}</figcaption></figure>`;
};
export function mediaPage(faqs) {
  const body = hero({
    eyebrow: 'Media production', trail: [[null, 'Media']], h1: 'Media production in Wigan',
    lead: 'Filming, editing, photography, podcasting and storytelling for businesses, community groups and heritage projects across Wigan and the North West.',
    ctas: btn('/get-started?need=media', 'Get a quote') + waBtn('WhatsApp us', 'Hi TCCN, I’d like to talk about some filming or photography.'),
    image: 'hero', alt: 'The Cross Community Network team at work in Wigan',
  }) + `
<section class="sec"><div class="wrap"><p class="eyebrow">What we produce</p><h2>Stories told properly</h2><div class="grid3">
${card('Video production & filming', 'Promos, case-study films, event coverage and documentary work, scripted, filmed and edited end to end.')}
${card('Photography', 'Commercial, product, portrait, event and heritage photography, ready for web and print.')}
${card('Podcasting', 'Recording, editing, artwork and distribution for business and community podcasts.')}
${card('Editing & post-production', 'Colour, sound, subtitles, motion graphics and social cut-downs in every format you need.')}
${card('Heritage & community storytelling', 'Archive-led films and photo essays capturing Wigan’s people, places and history.')}
${card('Social content packages', 'Monthly shoots giving you a steady stream of reels, stills and captions.')}
</div></div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">Our work</p><h2>Films we’ve made</h2><p class="lead">Real projects, filmed and edited by our team.</p><div class="fbvs">
${MEDIA_VIDEOS.filter(v => !v.hidden).map(fbVideo).join('')}
</div></div></section>
${impact('How media work funds local projects', 'Every commercial shoot is priced fairly, and the surplus goes into community work: inclusive workshops, SEND and carer projects, mental health and veteran support, and heritage recording across the Wigan borough.')}
${quick('Media services in Wigan: the quick answer', 'TCCN (The Cross Community Network CIC) is a Wigan-based media producer offering photography, video, filming, editing, podcasting and storytelling for businesses, community groups and heritage projects across Greater Manchester and the North West. Profits are reinvested in community projects.')}
<section class="sec"><div class="wrap"><p class="eyebrow">Looking for something specific?</p><div class="chips"><a class="btn ghost sm" href="/video-production-wigan">Video production & filming</a><a class="btn ghost sm" href="/aerial-photography-wigan">Aerial photography</a></div></div></section>
${faqBlock(faqs, 'Media: questions & answers')}
${ctaBand()}`;
  return { path: '/media', title: 'Media Production in Wigan', image: 'hero', desc: 'Video production, photography, podcasting and editing for businesses, charities and heritage projects in Wigan and the North West.', body, ld: [faqLd(faqs), crumbs([['/media', 'Media']]), ...MEDIA_VIDEOS.filter(v => !v.hidden).map(videoLd), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Media production', provider: { '@id': 'https://thecrossnetwork.co.uk/#org' }, areaServed: ['Wigan', 'Greater Manchester', 'North West England'] }] };
}

// ---------------- Design & print
const PORTFOLIO = [
  ['tote-coffee-in-hand', 'Yellow tote bag printed with “Coffee in hand, chaos in tote”', 'Totes'],
  ['tote-mum-heart', 'Yellow tote bag with a floral heart and “Mum” design', 'Totes'],
  ['tote-emotional-baggage', 'Black tote printed with “I carry emotional baggage and groceries”', 'Totes'],
  ['tote-im-fine', 'Red tote printed with “I’m fine, but the rest of you need therapy”', 'Totes'],
  ['tote-adhd', 'Pink tote printed with “Maybe she’s born with it, maybe it’s ADHD”', 'Totes'],
  ['elise-wildoria-happy-customer', 'Elise from Wildoria CIC holding a custom printed tote bag', 'Totes'],
  ['project-independence', 'Project Independence clothing supporting disabled UK veterans', 'Clothing'],
  ['the-wigan', 'The Wigan branded clothing', 'Clothing'],
  ['tccn-print-work-2533', 'Ataraxia CIC fundraisers at the Wigan 10K 2026 in race-day tops printed by TCCN', 'Clothing'],
  ['c-ste-print-workshop', 'C Ste community handyman workwear printed in Wigan', 'Workwear'],
  ['c-ste-handyman-print', 'C Ste community handyman print', 'Workwear'],
  ['snakes-lions', 'The Snakes and The Lions design', 'Design'],
  ['tote-made-little', 'White tote bag printed in full colour with an acorn and oak leaves and “Made Little: Create. Connect. Grow.”', 'Totes'],
  ['polished-to-perfection', '“Polished to Perfection” cleaning company logo printed in white on black workwear', 'Workwear'],
  ['polo-my-daddy-my-hero', 'Black polo shirt with a personalised “My Daddy My Hero” portrait print on the back', 'Clothing'],
];
export function printPage(faqs) {
  const cats = [...new Set(PORTFOLIO.map(p => p[2]))];
  const body = hero({
    eyebrow: 'Design & print', trail: [[null, 'Design & Print']], h1: 'Design & print in Wigan: tote bags, t-shirts, signs and flyers',
    lead: 'Clothing, tote bags, signage, posters, flyers and branding, designed and printed in Wigan. Profits go back into our Art, Media and Heritage projects.',
    ctas: btn('/get-started?need=apparel', 'Get a print quote') + btn('#work', 'See our work', 'ghost'),
    image: 'tote-coffee-in-hand', alt: 'Yellow tote bag printed by TCCN with “Coffee in hand, chaos in tote”', whole: true,
  }) + `
<section class="sec"><h2 class="vh">Why choose us for design and print</h2><div class="wrap grid3 mini">${[['Designed in-house', 'Logos, layouts and artwork, never templated. We listen first, design second.'], ['Printed properly', 'From a single tee or tote to a full signage rollout. Real materials, real finish.'], ['Every penny reinvested', 'Profits fund Art, Media and Heritage work across Wigan.']].map(([h, p]) => `<div><h3>${icon('spark')}${h}</h3><p>${p}</p></div>`).join('')}</div></section>
<section class="sec alt" id="work"><div class="wrap"><p class="eyebrow">Recent work</p><h2>A look at what we make</h2>
<div class="chips" role="group" aria-label="Filter work"><button type="button" aria-pressed="true" data-filter="">All</button>${cats.map(c => `<button type="button" aria-pressed="false" data-filter="${c}">${c}</button>`).join('')}</div>
<div class="gallery" data-gallery>${PORTFOLIO.map(([n, a, c]) => `<button type="button" class="g-it" data-cat="${c}" data-full="/img/${n}.webp" aria-label="View larger: ${esc(a)}">${img(n, a)}</button>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">Services</p><h2>Tell us what you need. We quote within one working day.</h2><p>Supplier prices change, so every job is quoted individually.</p>
<div class="grid3">${[['Bespoke clothing & totes', 'T-shirts, hoodies, workwear and tote bags printed in-house. Single items or batches.'], ['Logo & brand mark', 'A custom logo with two rounds of changes and final files for web and print.'], ['Full branding pack', 'Logo, colours, fonts, business cards and a one-page brand sheet.'], ['Posters & flyers', 'Designed and printed, A6 to A2, full colour, fast turnaround.'], ['Signage & banners', 'Indoor and outdoor signs, roll-ups and pull-up banners.'], ['Vehicle graphics', 'Van lettering, decals and full wraps, designed and applied.']].map(([h, p]) => `<article class="card"><h3>${h}</h3><p>${p}</p><p class="price-tag">Price on enquiry</p><a class="link" href="/get-started?need=apparel">Enquire ${icon('arrow')}</a></article>`).join('')}
<article class="card"><h3>Digital products on Etsy</h3><p>Printable planners, templates and community-made designs to download.</p><a class="link" href="https://thecrossmedia.etsy.com" rel="noopener">Shop on Etsy ${icon('arrow')}</a></article>
</div></div></section>
${impact('Buy a tee, fund a workshop', 'There are no shareholders and no dividends. Every penny our Design & Print work makes goes into art workshops for SEND young people and carers, media kit and training for community storytellers, heritage projects, and free design support for grassroots groups.')}
${quick('Printing in Wigan: the quick answer', 'TCCN (The Cross Community Network CIC) runs a community-owned design and print service in Wigan: custom clothing, workwear, tote bags, t-shirts and hoodies, flyers, posters, banners, signage, vehicle graphics, business cards and branding packs. Profits are reinvested in local Art, Media and Heritage projects.')}
<section class="sec"><div class="wrap"><p class="eyebrow">Looking for something specific?</p><div class="chips"><a class="btn ghost sm" href="/logo-design-wigan">Logo design & branding</a><a class="btn ghost sm" href="/t-shirt-printing-wigan">T-shirt & hoodie printing</a><a class="btn ghost sm" href="/flyers-and-business-cards-wigan">Flyers & business cards</a></div></div></section>
${faqBlock(faqs, 'Design & print: questions & answers')}
${ctaBand('Got a print job in mind?', 'Tell us what you need. We’ll quote, design and print.')}`;
  return { path: '/design-print', title: 'Design & Print in Wigan', image: 'tote-coffee-in-hand', desc: 'Custom tote bags, t-shirts, workwear, signage, flyers and branding designed and printed in Wigan by a Community Interest Company.', body, ld: [faqLd(faqs), crumbs([['/design-print', 'Design & Print']]), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Design and printing', provider: { '@id': 'https://thecrossnetwork.co.uk/#org' }, areaServed: ['Wigan', 'Greater Manchester', 'North West England'] }] };
}

// ---------------- Courses
export function coursesPage(faqs) {
  const body = hero({
    eyebrow: 'Courses & workshops', trail: [[null, 'Courses']], h1: 'Courses & community workshops in Wigan',
    lead: 'Creative and heritage-led sessions that bring people together, build confidence and make space for connection. Built around your group, never off the shelf.',
    ctas: btn('/get-started?need=community', 'Enquire about a workshop') + waBtn('WhatsApp us', 'Hi TCCN, I’d like to ask about a workshop.'),
    image: 'courses', alt: 'People taking part in a creative workshop',
  }) + `
<section class="sec"><div class="wrap"><div class="two">
<div><p class="eyebrow">For individuals & community groups</p><h2>Make, learn and connect</h2><div class="grid1">
${card('Art projects', 'Painting, illustration, mixed media and mural-making. All abilities welcome.')}
${card('Media projects', 'Filming, editing, podcasting and photography. Tell the story only you can tell.')}
${card('Wigan heritage', 'Archive-led, hands-on sessions rooted in Wigan’s mining, mill and folk history.')}
</div></div>
<div><p class="eyebrow">For companies</p><h2>Team sessions with substance</h2><div class="grid1">
${card('Team-building', 'Bespoke half and full-day sessions. Real making and real conversation, not awkward trust falls.')}
${card('Mental health at work', 'Practical workshops on stress, burnout and resilience, delivered with care and lived experience.')}
${card('Digital confidence', 'From TechMates-style drop-ins to design and creative technology sessions for your team.')}
</div></div></div></div></section>
<section class="sec alt"><div class="wrap narrow"><p class="eyebrow">Accessibility</p><h2>Everyone deserves to feel included</h2><p class="lead">Our community work is grounded in lived experience. Tell us about any barriers to taking part and we’ll talk through how to make your session welcoming: format, pace, location and support.</p>${btn('/about', 'About our community purpose', 'ghost')}</div></section>
${faqBlock(faqs, 'Courses: questions & answers')}
${ctaBand('Plan a session with us', `Tell us about your group and we’ll shape the session around you. Or email ${EMAIL}.`)}`;
  return { path: '/courses', title: 'Courses & Community Workshops in Wigan', image: 'courses', desc: 'Art, media, heritage, team-building and wellbeing workshops in Wigan, shaped around your group by a Community Interest Company.', body, ld: [faqLd(faqs), crumbs([['/courses', 'Courses']]), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Courses and community workshops', provider: { '@id': 'https://thecrossnetwork.co.uk/#org' }, areaServed: ['Wigan', 'Greater Manchester', 'North West England'] }] };
}
