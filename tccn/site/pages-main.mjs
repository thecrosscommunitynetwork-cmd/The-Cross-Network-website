// Home, about, community and the other main pages.
import { esc, icon, img, hero, btn, waBtn, ctaBand, mapBand, reviewsBlock, faqBlock, faqLd, crumbs, SERVICES, NETWORK, SITE, EMAIL, ORG, wa } from './lib.mjs';

const svcImg = { drone: ['drone-rooftop', 'Drone view of a roof in Wigan'], web: ['services-design', 'Web and brand design work'], media: ['hero', 'TCCN media work in Wigan'], print: ['tote-mum-heart', 'Tote bag printed by TCCN'], courses: ['courses', 'A creative community workshop'] };

export function homePage(posts) {
  const body = `<section class="home-hero"><div class="wrap hh-in">
<div class="hh-txt"><p class="eyebrow">Professional services · Community impact · Lasting stories</p>
<h1>Drone, web, media &amp; print in Wigan: <em>work that does good</em>.</h1>
<p class="lead">We’re The Cross Community Network: a Wigan Community Interest Company offering drone, web, media, design and print services. Every job helps fund our community, wellbeing and heritage work.</p>
<div class="ctas">${btn('/get-started', 'Get a free quote')}${waBtn('WhatsApp us', 'Hi TCCN, ')}</div>
<ul class="hh-facts"><li>${icon('shield')}Registered CIC No. 16834292</li><li>${icon('pin')}Based in Wigan, working across the North West</li><li>${icon('heart')}Profits reinvested locally</li></ul></div>
<div class="hh-art" aria-hidden="true">${img('drone-aerial', '', { eager: true, cls: 'a1', sizes: '(max-width:520px) 78vw, 380px' })}${img('tote-coffee-in-hand', '', { cls: 'a2', sizes: '(max-width:520px) 44vw, 215px' })}${img('community-support-dog-haigh-hall', '', { cls: 'a3', sizes: '(max-width:520px) 40vw, 195px' })}</div>
</div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">What we do</p><h2>Five services. One purpose.</h2>
<div class="svc">${SERVICES.filter(s => s[3] !== 'roots' && s[3] !== 'tree').map(([u, t, d, i]) => `<a class="svc-c" href="${u}">${img(...svcImg[i], { sizes: '(max-width:560px) 92vw, (max-width:900px) 46vw, 380px' })}<span class="svc-t">${icon(i)}<b>${t}</b><small>${d}</small><em>Explore ${icon('arrow')}</em></span></a>`).join('')}
<a class="svc-c svc-q" href="/questions"><span class="svc-t">${icon('search')}<b>Not sure what you need?</b><small>Browse our questions & answers, or just tell us your idea.</small><em>Ask us ${icon('arrow')}</em></span></a></div></div></section>
<section class="sec alt"><div class="wrap"><p class="eyebrow">How it works</p><h2>You hire us. The community wins.</h2>
<ol class="steps">${[['You hire us', 'For drone work, websites, media, print or courses. Simple briefs, honest quotes, no jargon.'], ['We do the work', 'Professional and fairly priced. From first sketch to final delivery, we look after the detail.'], ['It funds the community', 'Your invoice helps fund mental health support, veteran support, SEND families and local heritage in Wigan.']].map(([h, p], i) => `<li><span>${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div></section>
<section class="sec"><div class="wrap split"><div><p class="eyebrow">In plain English</p><h2>Connection, creativity and community action</h2>
<p>We support people facing challenges including chronic illness, disability, mental health difficulties, neurodiversity, loneliness and social disadvantage. Our own lived experience of chronic illness shapes the care we bring to our work.</p>
<p>Through design, media and heritage, we create opportunities for people to connect, take part and feel included.</p>${btn('/about', 'Our story', 'ghost')}</div>
<figure class="pic">${img('therapy-dog-tower', 'Kimie, our Japanese Akita and community support dog in training')}<figcaption><b>Meet Kimie</b>, our therapy dog in training. Once certified, she’ll join visits with carers, SEND families and people living with chronic conditions.</figcaption></figure></div></section>
<section class="sec roots-band"><div class="wrap split"><div><p class="eyebrow">Roots · Heritage & lineage</p><h2>From Wigan to Furness Abbey, and back to the 10th century</h2><p>Our own Cross family research, and our time volunteering on Find a Grave, took our tree back over a thousand years to our ancestral home at Furness Abbey. Order a framed surname history certificate from £29.99, or join the waiting list for full family tree research with Ancestry, FamilySearch and experienced historians.</p><div class="ctas">${btn('/roots#surname', 'Surname certificates')}${waBtn('Join the waiting list', 'Hi TCCN, please add me to the Roots family history waiting list.', 'light')}</div></div><ol class="roots-mini">${[['10th c.', 'Earliest generation in our tree'], ['1123', 'Furness Abbey founded'], ['1537', 'Abbey dissolved'], ['Today', 'Your story, next']].map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join('')}</ol></div></section>
<section class="sec alt"><div class="wrap"><div class="row-h"><div><p class="eyebrow">Recent work</p><h2>Made in Wigan</h2></div>${btn('/design-print#work', 'See more work', 'ghost')}</div>
<div class="strip">${['tote-mum-heart', 'tote-adhd', 'tccn-print-work-2533', 'drone-rooftop', 'tote-im-fine', 'the-wigan'].map(n => `<a href="${n.startsWith('drone') ? '/drone-services' : '/design-print#work'}">${img(n, n.replace(/-/g, ' '), { sizes: '(max-width:800px) 30vw, 180px' })}</a>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><div class="row-h"><div><p class="eyebrow">Journal</p><h2>Field notes from a Wigan CIC</h2></div>${btn('/journal', 'All stories', 'ghost')}</div>
<div class="posts">${posts.slice(0, 3).map(postCard).join('')}</div></div></section>
${reviewsBlock()}
<section class="sec net"><div class="wrap"><p class="eyebrow">The Cross Network</p><h2>One network, linked sites</h2><p class="lead">Our sites work together, so wherever you start you can find the rest.</p>
<div class="grid3">${NETWORK.map(([n, u, d]) => `<a class="card netc" href="${u === SITE ? '/about' : u}"${u === SITE ? '' : ' rel="noopener"'}>${n === 'The Magpye Map' ? img('maggie', 'Maggie the Magpye, mascot of The Magpye Map') : n === 'VCFSE Wigan Hub' ? img('vcfse-logo', 'VCFSE Connect logo') : img('ccn-logo', '')}<h3>${n}</h3><p>${d}</p></a>`).join('')}</div></div></section>
${ctaBand()}`;
  return { path: '/', title: `${ORG} | Drone & Web, Wigan`, image: 'og-default', desc: 'A Wigan Community Interest Company offering drone and aerial services, web design, media production, design and print, and workshops. Profits fund community, wellbeing and heritage projects.', body, ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: ORG, url: SITE + '/' }] };
}

export function postCard(p) {
  return `<a class="post" href="/journal/${p.slug}">${img(p.cover, '')}<span><small>${p.tag} · ${p.dateText} · ${p.mins} min read</small><b>${esc(p.title)}</b><em>${esc(p.excerpt)}</em></span></a>`;
}

export function aboutPage() {
  const body = hero({
    eyebrow: 'About us', trail: [[null, 'About']], h1: 'A Wigan CIC building work that gives back',
    lead: 'We combine creativity, technology and storytelling to help businesses, organisations and communities stand out, and we put the profit back into Wigan.',
    ctas: btn('/contact', 'Get in touch') + btn('#why', 'Why we do this', 'ghost'), image: 'hero', alt: 'The Cross Community Network team at work in Wigan',
  }) + `
<section class="sec"><div class="wrap split"><div><p class="eyebrow">Our story</p><h2>Professional services. Community impact. Lasting stories.</h2>
<p>We started TCCN because Wigan has more talent, history and heart than it usually gets credit for, and because the people doing the quiet, important work often go unseen.</p>
<p>Our team brings together designers, makers, pilots and storytellers. We work with businesses who want their projects to mean more, and with community groups who deserve the same standard of craft as anyone else.</p>
<p>As a CIC our assets are locked in: profits go to community initiatives and local heritage across Wigan. We also partner with selected charities, including <a href="https://blythswood.org" rel="noopener">Blythswood</a>, so the impact reaches beyond our own four walls.</p></div>
<div class="grid2 mini">${[['Community first', 'Profit funds the community programmes you’ll see across this site.'], ['Honest craft', 'Plain-English quotes, fair timelines and work we’re proud to put our name to.'], ['People we walk with', 'Carers, SEND families, makers, small business owners and neighbours.'], ['Creative + technical', 'Design, storytelling and technology, so good ideas travel further.']].map(([h, p]) => `<div><h3>${icon('spark')}${h}</h3><p>${p}</p></div>`).join('')}</div></div></section>
<section class="sec alt" id="why"><div class="wrap split"><figure class="pic">${img('therapy-dog', 'Therapy dog in training')}</figure>
<div><p class="eyebrow">Why we do this</p><h2>We work with people the system rushes past</h2>
<p>We support people living with mental health conditions, chronic illness and disabilities, giving them a place to share their views, shape what we do and be heard. We work hand in hand with their carers, because looking after someone you love is heavy work that often goes unseen.</p>
<ul class="stack">${[['A voice', 'Open forums, lived-experience panels and recorded conversations.'], ['Carers’ circle', 'Quiet support, practical resources, a tea and a chair.'], ['Therapy dog in training', 'Calm companionship for visits and group sessions.'], ['Safeguarded', 'Trauma-aware practice, clear boundaries, named leads.']].map(([h, p]) => `<li>${icon('heart')}<span><b>${h}.</b> ${p}</span></li>`).join('')}</ul>
${btn('/contact?s=refer', 'Refer someone, or yourself')}</div></div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">Timeline</p><h2>Where we’ve come from, and where we’re going</h2>
<ol class="tl">${[['4 Nov 2025', 'TCCN is founded as a Community Interest Company in Wigan.'], ['2026', 'TechMates digital drop-ins at Hindley Library, drone services, design & print, and our first journal stories.'], ['Jul 2026', 'Our community support dog at Haigh Hall’s Gates & Huts opening.'], ['Nov 2026', 'One year in, and building links with networks across Wigan and Bolton.'], ['Next', 'A home of our own, a mobile media van and a networking group with a soul.']].map(([d, t]) => `<li><b>${d}</b><p>${t}</p></li>`).join('')}</ol>
<p class="more"><a href="/future">Read about our plans ${icon('arrow')}</a></p></div></section>
${ctaBand('Want to work with us?', 'A project, a partnership, or just an idea. We’d love to hear from you.')}`;
  return { path: '/about', title: 'About Us: a Wigan community CIC', image: 'hero', desc: 'The Cross Community Network CIC is a Wigan social enterprise combining creative and technical services with community support, wellbeing and heritage work.', body, ld: [crumbs([['/about', 'About']])] };
}

export function eventsPage(posts, faqs) {
  const body = hero({
    eyebrow: 'Community', trail: [[null, 'Community']], h1: 'Community events & drop-ins in Wigan',
    lead: 'Community support, skills, volunteering, creativity and heritage across Wigan and Greater Manchester. Come along, take part, or bring an idea.',
    ctas: btn('#techmates', 'TechMates drop-ins') + btn('https://vcfse.co.uk', 'VCFSE Wigan hub ↗', 'ghost'), image: 'techmates-hindley-poster', alt: 'TechMates Hindley poster, Chapter One library', whole: true,
  }) + `
<section class="sec" id="techmates"><div class="wrap split"><div><p class="eyebrow">Regular session</p><h2>TechMates &amp; Chat at Hindley Library</h2>
<p>Help with getting online, everyday technology and staying safe, in a friendly, no-pressure setting. Drop in, no booking needed.</p>
<p>We’re looking at funding to grow TechMates through 2027, adding group sessions that mix digital skills with design, photography and creativity.</p>
${waBtn('Ask about the next session', 'Hi TCCN, when is the next TechMates session?', '')}</div>
<figure class="pic">${img('techmates-poster', 'TechMates poster', { cls: 'whole' })}</figure></div></section>
<section class="sec alt"><div class="wrap"><p class="eyebrow">Get involved</p><h2>Ways to take part</h2><div class="grid3">
<a class="card" href="/growth-hub#volunteer"><h3>Volunteer</h3><p>Workshop helpers, carers’ circle hosts, photographers and friendly faces.</p></a>
<a class="card" href="/partners"><h3>Partner with us</h3><p>Run a class, host a workshop or explore an idea together.</p></a>
<a class="card" href="https://themagpyemap.co.uk" rel="noopener"><h3>Explore Wigan’s heritage</h3><p>Side quests, history and folklore on The Magpye Map.</p></a>
</div></div></section>
<section class="sec"><div class="wrap"><div class="row-h"><div><p class="eyebrow">Journal</p><h2>Latest stories</h2></div>${btn('/journal', 'All stories', 'ghost')}</div><div class="posts">${posts.slice(0, 3).map(postCard).join('')}</div></div></section>
<section class="sec alt"><div class="wrap narrow"><p class="eyebrow">Our approach</p><h2>Building stronger communities across Wigan and Greater Manchester</h2>
<p>Many community organisations rely heavily on grants to survive. We believe long-term sustainability comes from a balanced model: community support alongside responsible social enterprise. By earning income through community-focused services, we reinvest in local initiatives, equipment, training, volunteering, creative projects and, in future, community hubs across Wigan and Greater Manchester.</p>
<p>We’re also developing a Community Print and Design Hub: affordable design and printing for local groups, with skills, volunteering and work experience built in. Looking to 2030, we aim to grow a network of community hubs for learning, creativity, wellbeing and social enterprise.</p></div></section>
${faqBlock(faqs, 'Community: questions & answers')}
${ctaBand('Ready to get involved?', 'Volunteer, partner, support our work, or just say hello.')}`;
  return { path: '/events', title: 'Community, Events & TechMates', image: 'techmates-hindley-poster', desc: 'Community drop-ins, TechMates digital help at Hindley Library, volunteering and partnerships from a Wigan Community Interest Company.', body, ld: [faqLd(faqs), crumbs([['/events', 'Community']])] };
}

export function growthPage() {
  const body = hero({
    eyebrow: 'Growth Hub', trail: [[null, 'Growth Hub']], h1: 'Funding, jobs and volunteering in one place',
    lead: 'Grant support for CICs and charities, plus roles and volunteering at TCCN.', ctas: btn('#funding', 'Funding support') + btn('#volunteer', 'Volunteer', 'ghost'),
  }) + `
<section class="sec" id="funding"><div class="wrap split"><div><p class="eyebrow">Funding</p><h2>We’ll write the application for you</h2>
<p>Got a project or community need? Send us the idea and we’ll look for UK grants your CIC or charity can apply for, then write the full application on your behalf.</p>
<p>We’re a business, so there is a catch, but it won’t cost you a penny of your own money. On successful grants we take an agreed share, written clearly into the application up front. <b>No win, no fee.</b></p>
${btn(`mailto:${EMAIL}?subject=${encodeURIComponent('Funding idea')}`, 'Send us your idea')} ${waBtn('WhatsApp us', 'Hi TCCN, I have a funding idea I’d like help with.')}</div>
<ul class="stack">${['Sketch out the project or need (a PDF is perfect)', 'We match it against open grants', 'We write the application with you', 'You only pay a share if it’s funded'].map((x, i) => `<li><span class="n">${i + 1}</span>${x}</li>`).join('')}</ul></div></section>
<section class="sec alt" id="jobs"><div class="wrap narrow"><p class="eyebrow">Jobs</p><h2>Paid roles</h2><p>We’re a small team that believes in paying fairly and giving people room to grow. When roles open, they’ll be listed here: designers, makers, course leaders and admin.</p><p><b>No open roles right now.</b> Send your CV anyway; we keep great people on file.</p>${btn(`mailto:${EMAIL}?subject=${encodeURIComponent('CV')}`, 'Send your CV', 'ghost')}</div></section>
<section class="sec" id="volunteer"><div class="wrap split"><div><p class="eyebrow">Volunteer</p><h2>Volunteers are the backbone of TCCN</h2><p>Every hour you give lands somewhere meaningful.</p>${waBtn('Volunteer with us', 'Hi TCCN, I’d like to volunteer.', '')}</div>
<ul class="stack">${['Course assistant (art, media, heritage)', 'Carers’ circle host', 'Community photographer or videographer', 'Networking event helper', 'TechMates helper'].map(x => `<li>${icon('heart')}${x}</li>`).join('')}</ul></div></section>
${ctaBand()}`;
  return { path: '/growth-hub', title: 'Growth Hub: Funding, Jobs & Volunteering', desc: 'Grant-writing support for CICs and charities on a no-win, no-fee basis, plus jobs and volunteering with TCCN in Wigan.', body, ld: [crumbs([['/growth-hub', 'Growth Hub']])] };
}

export function vcfsePage(faqs) {
  const body = hero({
    eyebrow: 'VCFSE sector', trail: [[null, 'VCFSE']], h1: 'Support for VCFSE groups in Wigan & the North West',
    lead: 'Practical help for Voluntary, Community, Faith and Social Enterprise groups: funding support, shared services and a friendly local team.',
    ctas: btn('https://vcfse.co.uk', 'Visit the VCFSE Wigan hub ↗') + btn('/contact?s=vcfse', 'Talk to us', 'ghost'),
  }) + `
<section class="sec"><div class="wrap split"><div><p class="eyebrow">Where we work</p><h2>Supporting the sector where we live</h2><p>We work alongside VCFSE Wigan, VCFSE Greater Manchester, VCFSE Lancashire and organisations across the North West, sharing what we’ve learned running our own community projects.</p></div>
<ul class="stack">${['Funding support and grant writing (see our Growth Hub)', 'Low-cost design and print: leaflets, banners, uniforms', 'Drone photography for community buildings and land', 'Courses, mentoring and volunteer opportunities', 'Heritage, SEND and veteran project delivery'].map(x => `<li>${icon('check')}${x}</li>`).join('')}</ul></div></section>
${faqBlock(faqs, 'VCFSE: questions & answers')}
${ctaBand('Work with us', 'Whether you’re in Wigan, Greater Manchester, Lancashire or the wider North West, we’re happy to chat.')}`;
  return { path: '/vcfse', title: 'VCFSE Support in Wigan & Greater Manchester', desc: 'Funding support, design and print, drone photography and project delivery for VCFSE groups in Wigan, Greater Manchester and the North West.', body, ld: [faqLd(faqs), crumbs([['/vcfse', 'VCFSE']])] };
}

const PARTNERS = [
  ['Blythswood', 'https://blythswood.org', 'Christian charity bringing relief, education and community support across the UK and beyond.'],
  ['The Girls Club', 'https://thegirlsclub.life', 'Weekly peer support sessions, events and community for women 18+ across the UK.', 'the-girls-club'],
  ['Professionals Of', 'https://www.professionalsof.co.uk', 'A network connecting professionals with opportunity, training and meaningful work.'],
  ['WBCF', 'https://wbcf.co.uk', 'Wigan Borough Community Foundation: grass-roots support and community building.'],
  ['Thrive CIC', 'https://thrivecic.co.uk/', 'Community interest company supporting wellbeing, growth and connection.', 'thrive-cic'],
  ['Cotton Works Friday Club', 'https://cotton-works.co.uk/friday-club/', 'Weekly Friday Club bringing the community together at Cotton Works.'],
  ['Hailstone Holistics', 'https://hailstoneholistics.my.canva.site', 'Holistic wellbeing practitioner and partner for health and mindfulness sessions.', 'hailstone-holistics'],
  ['The Growth Company', 'https://www.growthco.uk', 'Skills, employment and business growth across Greater Manchester.', 'growth-company'],
  ['Northgate Vehicle Hire', 'https://www.northgatevehiclehire.co.uk/', 'Vehicle hire partner supporting community projects on the move.'],
  ['Church of Christ', 'https://church-of-christ.org', 'Faith community partner supporting our mission and outreach.'],
  ['Cornwall Scrapstore', 'https://cornwallscrapstore.co.uk', 'Reuse and creative re-purposing: inspiration for sustainable practice.'],
  ['Wigan Council', 'https://www.wigan.gov.uk', 'Local authority and civic partner for projects across the borough.', 'wigan-council'],
  ['Project Independence Veterans', 'https://projectindependenceveterans.org', 'Rebuilding lives and restoring dignity for disabled UK veterans and communities.', 'project-independence-veterans'],
];
export function partnersPage() {
  const body = hero({ eyebrow: 'Together', trail: [[null, 'Partners']], h1: 'Partners & useful links', lead: 'The people, charities and organisations we work alongside. Explore them, support them, get involved.' }) + `
<section class="sec"><div class="wrap"><div class="partners">${PARTNERS.map(([n, u, d, logo]) => `<a class="partner" href="${u}" rel="noopener">${logo ? img(logo, `${n} logo`) : `<span class="mono" aria-hidden="true">${n.split(/\s+/).map(w => w[0]).join('').slice(0, 3)}</span>`}<span><b>${n}</b><small>${new URL(u).hostname.replace(/^www\./, '')}</small><em>${d}</em></span></a>`).join('')}</div></div></section>
${ctaBand('Want to work with us?', 'Fancy running a class, hosting a workshop or delivering a community session? Let’s have a coffee and a chat.')}`;
  return { path: '/partners', title: 'Partners & Useful Links', desc: 'Charities, community groups and organisations The Cross Community Network CIC works alongside in Wigan and beyond.', body, ld: [crumbs([['/partners', 'Partners']])] };
}

export function futurePage() {
  const body = hero({ eyebrow: 'What’s next', trail: [[null, 'Future']], h1: 'A home. A van. A network.', lead: 'The shape of TCCN is forming. Here’s where we’re heading, and how you can help us get there.' }) + `
<section class="sec"><div class="wrap"><ol class="phases">${[['A home of our own', 'A base in Wigan we can grow into: workshop, studio, quiet rooms and a kitchen with the kettle always on, hosting our courses, drop-ins and the monthly network.'], ['A mobile media van', 'Fitted out for filming and editing, and going to the people who can’t come to us.'], ['A networking group with a soul', 'Once a month, the TCCN network meets to make introductions, share work and back each other. Real conversations, real outcomes.']].map(([h, p], i) => `<li><span>Phase ${i + 1}</span><h2>${h}</h2><p>${p}</p></li>`).join('')}</ol></div></section>
${ctaBand('Want to help us get there faster?', 'Sponsorship, partnership, premises, expertise: we’re listening.')}`;
  return { path: '/future', title: 'Where We’re Heading', desc: 'Our plans: a community base in Wigan, a mobile media van and a monthly networking group.', body, ld: [crumbs([['/future', 'Future']])] };
}

export const CONTACT_TOPICS = [['drone', 'Drone or aerial work'], ['web', 'A website'], ['media', 'Filming or photography'], ['print', 'Design, clothing or print'], ['course', 'A course or workshop'], ['vcfse', 'Support for a community group'], ['refer', 'Referring someone (or myself)'], ['volunteer', 'Volunteering'], ['other', 'Something else']];
export function contactPage() {
  const body = hero({ eyebrow: 'Get in touch', trail: [[null, 'Contact']], h1: 'Contact The Cross Community Network', lead: 'A project, a course, a question, or just a chat. We reply personally, usually within one working day.' }) + `
<section class="sec"><div class="wrap two">
<form class="cform" data-contact novalidate>
<fieldset><legend>1. What can we help with?</legend><div class="topics">${CONTACT_TOPICS.map(([v, t], i) => `<label><input type="radio" name="topic" value="${v}"${i === 0 ? ' required' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>2. Tell us a little more</legend>
<label>Your name<input name="name" autocomplete="name" maxlength="80" required></label>
<label>Where is it? (town or postcode, optional)<input name="where" maxlength="60"></label>
<label>What do you need?<textarea name="msg" rows="5" maxlength="1500" required placeholder="A few lines is plenty: what, roughly when, and anything we should know."></textarea></label>
</fieldset>
<fieldset><legend>3. Send it</legend><p class="note">Your message opens in WhatsApp or your email app, ready to send. Nothing you write is stored on this website.</p>
<div class="ctas"><button class="btn" type="submit" value="wa">${icon('chat')} Send on WhatsApp</button><button class="btn ghost" type="submit" value="mail">${icon('mail')} Send by email</button></div>
<p class="form-err" role="alert" hidden></p></fieldset>
</form>
<aside class="side"><h2>Other ways to reach us</h2>
<p>${icon('mail')} <a href="mailto:${EMAIL}">${EMAIL}</a></p><p>${icon('chat')} <a href="${wa('Hi TCCN, ')}" rel="noopener">WhatsApp</a></p><p>${icon('pin')} Wigan, Greater Manchester. Site visits across the North West.</p>
<h3>Not sure where to start?</h3><p>As a Community Interest Company we adapt to what the community needs. If your idea isn’t listed, tell us anyway: we can help, point you to someone who can, or build something new around it.</p>
<p><a href="/questions">Browse questions &amp; answers ${icon('arrow')}</a></p></aside>
</div></section>
<section class="sec alt" id="ideas"><div class="wrap two">
<div><p class="eyebrow">Have your say</p><h2>What does your community need?</h2>
<p class="lead">A missing service, a problem nobody is fixing, an idea for your street or a project that’s working well. Tell us: we read every one and use them to decide what we do next.</p>
<p class="note">Only our team sees what you send. We never publish it with your name. Leave your email only if you’d like a reply.</p></div>
<form class="cform" data-suggest novalidate>
<fieldset><legend>Your suggestion</legend>
<div class="topics">${[['need', 'Something we need'], ['idea', 'An idea'], ['problem', 'A problem to fix'], ['praise', 'Something that works'], ['other', 'Something else']].map(([v, t], i) => `<label><input type="radio" name="kind" value="${v}"${i === 0 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
<label>Where? (area or town, optional)<input name="area" maxlength="60" placeholder="e.g. Ince, Pemberton, all of Wigan"></label>
<label>Tell us about it<textarea name="text" rows="4" maxlength="1500" required></textarea></label>
<label>Your first name (optional)<input name="name" maxlength="60" autocomplete="given-name"></label>
<label>Email (optional, only if you’d like a reply)<input name="email" type="email" maxlength="200" autocomplete="email"></label>
<label class="tick"><input type="checkbox" name="reply"> Yes, please reply to me</label>
<div class="ctas"><button class="btn" type="submit">${icon('arrow')} Send suggestion</button></div>
<p class="form-err" role="alert" hidden></p><p class="form-ok" role="status" hidden>Thank you. Your suggestion has reached our team.</p></fieldset>
</form></div></section>`;
  return { path: '/contact', title: 'Contact Us: websites, drones, print', desc: 'Contact The Cross Community Network CIC in Wigan by WhatsApp or email about drone work, websites, media, print, courses or community projects.', body, ld: [crumbs([['/contact', 'Contact']])] };
}

export function questionsPage(groups) {
  const all = groups.flatMap(g => g.list);
  const body = hero({ eyebrow: 'Q&A', trail: [[null, 'Questions & answers']], h1: 'Questions & answers', lead: 'Straight answers to the things people ask us most. Can’t find yours? Ask us and we’ll add it.' }) + `
<section class="sec"><div class="wrap narrow">
<label class="qsearch">${icon('search')}<span class="sr">Search questions</span><input type="search" data-qsearch placeholder="Search, e.g. roof, price, t-shirts" autocomplete="off"></label>
<div class="chips" role="group" aria-label="Filter by topic"><button type="button" aria-pressed="true" data-qfilter="">All</button>${groups.map(g => `<button type="button" aria-pressed="false" data-qfilter="${g.id}">${g.name}</button>`).join('')}</div>
<p class="q-count" aria-live="polite" data-qcount>${all.length} questions</p>
${groups.map(g => `<section class="qgroup" data-qgroup="${g.id}"><h2 id="${g.id}"><a href="${g.page}">${g.name}</a></h2><div class="faq">${g.list.map(f => `<details data-q><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section>`).join('')}
<p class="q-none" data-qnone hidden>No matches. ${btn(wa('Hi TCCN, I have a question: '), 'Ask us on WhatsApp')}</p>
</div></section>`;
  return { path: '/questions', title: 'Questions & Answers', desc: 'Answers about drone roof checks, prices, websites, printing, media, courses and community support from The Cross Community Network CIC in Wigan.', body, ld: [faqLd(all), crumbs([['/questions', 'Questions & answers']])] };
}

export function journalIndex(posts) {
  const body = hero({ eyebrow: 'Journal', trail: [[null, 'Journal']], h1: 'Field notes from a Wigan CIC', lead: 'Stories from our drone work, community projects and what we’re learning along the way.' }) + `
<section class="sec"><div class="wrap"><div class="posts big">${posts.map(postCard).join('')}</div><p class="more"><a href="/rss.xml">Follow by RSS ${icon('arrow')}</a></p></div></section>`;
  return { path: '/journal', title: 'Journal: Wigan CIC news and guides', desc: 'Stories, guides and updates from The Cross Community Network CIC in Wigan.', body, ld: [crumbs([['/journal', 'Journal']])] };
}

export function journalPost(p, others) {
  const body = `<article class="art"><header class="art-h"><div class="wrap narrow">
<nav class="bc" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/journal">Journal</a></nav>
<p class="eyebrow">${p.tag} · <time datetime="${p.date}">${p.dateText}</time> · ${p.mins} min read</p><h1>${esc(p.title)}</h1><p class="lead">${esc(p.excerpt)}</p>
<button class="share" type="button" data-share data-title="${esc(p.title)}">${icon('share')} Share</button></div></header>
<figure class="art-img wrap">${img(p.cover, '', { eager: true })}</figure>
<div class="wrap art-grid">${p.toc.length > 2 ? `<nav class="toc" aria-label="In this article"><p>In this article</p><ol>${p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>` : '<span></span>'}
<div class="prose">${p.html}</div></div></article>
<section class="sec alt"><div class="wrap"><h2>More from the journal</h2><div class="posts">${others.map(postCard).join('')}</div></div></section>${/heritage|family-history|haigh|magpye/.test(p.slug) ? mapBand() : ''}${ctaBand()}`;
  return {
    path: `/journal/${p.slug}`, title: p.title, desc: p.excerpt, image: p.cover, type: 'article', body,
    ld: [...(p.faq && p.faq.length ? [faqLd(p.faq)] : []), crumbs([['/journal', 'Journal'], [`/journal/${p.slug}`, p.title]]), { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.excerpt, datePublished: p.date, image: `${SITE}/img/${p.cover}.webp`, author: { '@type': 'Organization', name: ORG }, publisher: { '@id': SITE + '/#org' }, mainEntityOfPage: `${SITE}/journal/${p.slug}` }],
  };
}

const LEGAL_DESC = {
  '/privacy': 'How The Cross Community Network CIC looks after your data, what our website statistics count, and the terms for our services.',
  '/cookies': 'This website sets no cookies (YouTube may, only if you play one of our videos). See the small notes it keeps in your browser and how to turn website statistics off.',
};
export function legalPage(path, title, html) {
  const body = hero({ eyebrow: 'The small print', trail: [[null, title]], h1: title, lead: '' }) + `<section class="sec"><div class="wrap narrow prose">${html}</div></section>`;
  return { path, title, desc: LEGAL_DESC[path] || `${title} for The Cross Community Network CIC.`, body };
}

export function notFoundPage() {
  const body = `<section class="sec nf"><div class="wrap narrow"><p class="eyebrow">404</p><h1>We can’t find that page</h1><p class="lead">It may have moved when we rebuilt the site. Try one of these:</p><div class="ctas">${btn('/', 'Home')}${btn('/questions', 'Questions & answers', 'ghost')}${btn('/contact', 'Contact us', 'ghost')}</div></div></section>`;
  return { path: '/404', title: 'Page not found', desc: 'Page not found.', body };
}
