// Focused Wigan pages, one per thing people search for ("logo design Wigan", "t-shirt printing Wigan" and so on).
// Every fact here is already on our main service pages; these pages only put it in one place per subject.
// Added 24 Dec 2026 so each subject has its own page, as the sites above us in Google do.
import { esc, icon, img, hero, btn, waBtn, ctaBand, faqBlock, faqLd, crumbs } from './lib.mjs';

const ORG_ID = { '@id': 'https://thecrossnetwork.co.uk/#org' };
const AREAS = ['Wigan', 'Ashton-in-Makerfield', 'Hindley', 'Leigh', 'Standish', 'Orrell', 'Ince', 'Pemberton', 'Atherton', 'Tyldesley'];
const card = (h, p) => `<article class="card"><h3>${h}</h3><p>${p}</p></article>`;
const gallery = list => `<div class="gallery" data-gallery>${list.map(([n, a]) => `<button type="button" class="g-it" data-full="/img/${n}.webp" aria-label="View larger: ${esc(a)}">${img(n, a)}</button>`).join('')}</div>`;
const areas = what => `<section class="sec alt"><div class="wrap narrow"><p class="eyebrow">Where we work</p><h2>${what} across the Wigan borough</h2><p>We are based in Wigan and work across ${AREAS.slice(0, -1).join(', ')} and ${AREAS.at(-1)}, and the wider Greater Manchester and North West area.</p></div></section>`;
const related = links => `<section class="sec"><div class="wrap"><p class="eyebrow">Related</p><h2>You might also need</h2><div class="grid3">${links.map(([u, h, p]) => `<article class="card"><h3><a href="${u}">${h}</a></h3><p>${p}</p></article>`).join('')}</div></div></section>`;
const service = (type, path) => ({ '@context': 'https://schema.org', '@type': 'Service', serviceType: type, url: 'https://thecrossnetwork.co.uk' + path, provider: ORG_ID, areaServed: AREAS.map(name => ({ '@type': 'Place', name })) });

const PAGES = [
  {
    path: '/logo-design-wigan', crumb: 'Logo Design', image: 'polished-to-perfection', type: 'Logo design and branding',
    title: 'Logo Design & Branding in Wigan',
    desc: 'Custom logo design and full branding packs in Wigan: logo, colours, fonts and business cards, designed from scratch in-house by a Wigan Community Interest Company.',
    h1: 'Logo design & branding in Wigan', eyebrow: 'Logo design',
    lead: 'A logo made for your business, not a template with your name on it. Designed from scratch in Wigan, with final files ready for your website, signs, clothing and print.',
    cta: ['/get-started?need=apparel', 'Get a logo quote', 'Hi TCCN, I’d like a quote for a logo.'],
    alt: '“Polished to Perfection” cleaning company logo printed in white on black workwear',
    intro: ['What you get', 'We listen first, design second', 'Everything is designed in-house. We talk about your business and who you want to reach before we draw anything.'],
    cards: [['Logo & brand mark', 'A custom logo with two rounds of changes, and final files for web and print.'], ['Full branding pack', 'Logo, colours, fonts, business cards and a one-page brand sheet, so everything you make looks like it belongs together.'], ['Ready to use everywhere', 'We design and print too, so the same logo goes straight onto clothing, tote bags, signs, flyers and your website.']],
    work: [['polished-to-perfection', '“Polished to Perfection” logo printed on black workwear'], ['snakes-lions', 'The Snakes and The Lions design'], ['the-wigan', 'The Wigan branded clothing'], ['tote-made-little', 'Made Little logo printed on a white tote bag']],
    price: 'Every job is quoted individually. Tell us what you need and we usually come back with a fixed quote within one working day.',
    faqs: [
      ['Do you design logos in Wigan?', 'Yes. TCCN designs custom logos and branding packs in-house in Wigan, for businesses, charities and community groups across the borough and the North West.'],
      ['What is included in a logo?', 'A custom logo with two rounds of changes, and final files for web and print.'],
      ['What is in a full branding pack?', 'Your logo, colours, fonts, business cards and a one-page brand sheet.'],
      ['Can you print my logo on clothing and signs?', 'Yes. We also print t-shirts, hoodies, workwear, tote bags, flyers, posters, banners and signage, so we can put your new logo straight onto them.'],
      ['How much does a logo cost?', 'Prices depend on what you need, so every job is quoted individually. We usually reply with a fixed quote within one working day.'],
    ],
    related: [['/flyers-and-business-cards-wigan', 'Flyers & business cards', 'Put your new logo on cards, flyers and posters.'], ['/t-shirt-printing-wigan', 'T-shirt printing', 'Your logo on t-shirts, hoodies and workwear.'], ['/web-design', 'Web design', 'A website to match your new brand, from £299.']],
  },
  {
    path: '/t-shirt-printing-wigan', crumb: 'T-shirt Printing', image: 'tccn-print-work-2533', type: 'Custom t-shirt and clothing printing',
    title: 'Custom T-shirt & Hoodie Printing in Wigan',
    desc: 'Custom t-shirts, hoodies, workwear and tote bags printed in-house in Wigan, from a single item to full batches. Designed and printed by a Wigan Community Interest Company.',
    h1: 'Custom t-shirt & hoodie printing in Wigan', eyebrow: 'Clothing printing',
    lead: 'T-shirts, hoodies, polo shirts, workwear and tote bags printed in-house in Wigan. One-off gifts, team kit, event tops and staff uniforms, from a single item to full batches.',
    cta: ['/get-started?need=apparel', 'Get a print quote', 'Hi TCCN, I’d like a quote for some printed t-shirts.'],
    alt: 'Ataraxia CIC fundraisers at the Wigan 10K 2026 in race-day tops printed by TCCN',
    intro: ['What we print', 'From one tee to a whole team', 'We handle personal, business, event, uniform and community group orders, and we can design the artwork for you.'],
    cards: [['T-shirts & hoodies', 'Single items or batches, for events, clubs, fundraisers and gifts.'], ['Workwear & uniforms', 'Your logo on polos and workwear for you and your staff.'], ['Tote bags', 'Printed totes for shops, events, giveaways and merchandise.']],
    work: [['tccn-print-work-2533', 'Ataraxia CIC fundraisers at the Wigan 10K 2026 in race-day tops printed by TCCN'], ['project-independence', 'Project Independence clothing supporting disabled UK veterans'], ['c-ste-print-workshop', 'C Ste community handyman workwear printed in Wigan'], ['polo-my-daddy-my-hero', 'Black polo shirt with a personalised “My Daddy My Hero” portrait print'], ['tote-coffee-in-hand', 'Yellow tote bag printed with “Coffee in hand, chaos in tote”'], ['elise-wildoria-happy-customer', 'Elise from Wildoria CIC holding a custom printed tote bag']],
    price: 'Simple jobs, such as single-item clothing, are usually ready in 3 to 5 working days once you have approved the artwork. Larger runs take longer, and we confirm timings with your quote.',
    faqs: [
      ['Do you print custom t-shirts in Wigan?', 'Yes. We print t-shirts, hoodies, workwear and tote bags in-house in Wigan, from a single item to full batches.'],
      ['Can I order just one t-shirt?', 'Yes. We print single items as well as batches, for personal, business, event, uniform and community group orders.'],
      ['Can you design the artwork?', 'Yes. Everything is designed in-house. We listen first and design from scratch rather than using templates.'],
      ['How long does it take?', 'Single-item clothing is typically 3 to 5 working days once the artwork is signed off. Larger runs take longer, and we confirm timings on your quote.'],
      ['How much does t-shirt printing cost?', 'Prices vary by garment, print and quantity, so every job is quoted individually. We usually come back with a fixed quote within one working day.'],
    ],
    related: [['/logo-design-wigan', 'Logo design', 'Need a logo to print? We design those too.'], ['/journal/custom-printed-clothing-and-tote-bags-guide', 'Buyer’s guide', 'Fabrics, print methods, sizes and artwork tips.'], ['/flyers-and-business-cards-wigan', 'Flyers & business cards', 'Matching print for your event or business.']],
  },
  {
    path: '/flyers-and-business-cards-wigan', crumb: 'Flyers & Business Cards', image: 'the-wigan', type: 'Flyer, poster and business card design and printing',
    title: 'Flyers, Posters & Business Cards in Wigan',
    desc: 'Flyers and posters from A6 to A2, business cards, banners and signs, designed and printed in Wigan. Fast turnaround and a fixed quote, from a Wigan Community Interest Company.',
    h1: 'Flyers, posters & business cards in Wigan', eyebrow: 'Print',
    lead: 'Flyers, posters, business cards, banners and signs, designed and printed in Wigan. Full colour, fast turnaround, and a fixed quote before we start.',
    cta: ['/get-started?need=apparel', 'Get a print quote', 'Hi TCCN, I’d like a quote for some flyers or business cards.'],
    alt: 'The Wigan branded clothing designed and printed by TCCN',
    intro: ['What we print', 'Designed and printed in one place', 'Send us your artwork, or let us design it for you. Either way you see a proof before anything is printed.'],
    cards: [['Posters & flyers', 'Designed and printed, A6 to A2, full colour, fast turnaround.'], ['Business cards', 'Part of our full branding pack, or on their own to match the logo you already have.'], ['Signs & banners', 'Indoor and outdoor signs, roll-ups and pull-up banners.']],
    work: [['the-wigan', 'The Wigan branded clothing'], ['snakes-lions', 'The Snakes and The Lions design'], ['polished-to-perfection', '“Polished to Perfection” logo printed on workwear']],
    price: 'Flyers and small signs are typically ready in 3 to 5 working days once the artwork is signed off. Every job is quoted individually, usually within one working day.',
    faqs: [
      ['Do you print flyers in Wigan?', 'Yes. We design and print posters and flyers from A6 to A2 in full colour, with a fast turnaround.'],
      ['Do you print business cards?', 'Yes. Business cards come as part of our full branding pack, and we can print them on their own too.'],
      ['Can you design my flyer?', 'Yes. Everything is designed in-house, from layouts to full branding packs.'],
      ['How quickly can I have them?', 'Flyers and small signage are typically 3 to 5 working days once the artwork is signed off.'],
      ['How much does it cost?', 'Prices vary by size, paper and quantity, so every job is quoted individually. We usually reply with a fixed quote within one working day.'],
    ],
    related: [['/logo-design-wigan', 'Logo design', 'A logo and brand to put on your print.'], ['/t-shirt-printing-wigan', 'T-shirt printing', 'Tops and totes to match your flyers.'], ['/design-print', 'All design & print', 'Signs, vehicle graphics and more.']],
  },
  {
    path: '/aerial-photography-wigan', crumb: 'Aerial Photography', image: 'drone-aerial', type: 'Aerial photography and drone video',
    title: 'Aerial Photography & Drone Video in Wigan',
    desc: 'Drone photography and video of homes, businesses, land, events and heritage sites across Wigan and the North West. Our own imagery, flown responsibly by a Wigan CIC.',
    h1: 'Aerial photography & drone video in Wigan', eyebrow: 'Aerial photography',
    lead: 'Photos and video from angles you can’t get on the ground: properties, businesses, land, events, heritage sites and community projects. Flown responsibly from our base in Wigan.',
    cta: ['/drone-services#estimate', 'Get a starting price', 'Hi TCCN, I’d like some aerial photography.'],
    alt: 'Aerial drone photograph of land near Wigan, Greater Manchester',
    intro: ['What we shoot', 'Our own imagery, never stock', 'High-resolution stills and video to file, share and revisit, strong enough for reports, websites, funding bids and social media.'],
    cards: [['Property & business photos', 'Homes, shops, offices and land, photographed from the air.'], ['Drone video', 'Promotional campaigns, property marketing and social content, made to look good.'], ['Events & landscapes', 'Community events, landscapes and heritage sites, with the context and scale you can’t see from the ground.']],
    work: [['drone-aerial', 'Aerial photography over land near Wigan'], ['drone-rooftop', 'Drone view of a residential roof in Wigan'], ['drone-pilot', 'Drone pilot preparing a flight in Greater Manchester']],
    price: 'Travel up to 10 miles from Wigan is included. Further afield costs extra, so ask when booking. Your price is confirmed in your quote before any work starts.',
    faqs: [
      ['Do you do aerial photography in Wigan?', 'Yes. We photograph and film properties, businesses, land, events and community projects from the air, from our base in Wigan.'],
      ['Do you fly within the rules?', 'Yes. We fly responsibly within CAA rules, are insured for commercial work, and check every location before we commit.'],
      ['Can you film drone video too?', 'Yes: promotional campaigns, property marketing and social and digital content. We also take on editing and hyperlapse work.'],
      ['How far do you travel?', 'We fly regularly around Wigan and travel across Greater Manchester, Lancashire, Merseyside and Cheshire. Travel up to 10 miles from Wigan is included.'],
      ['Can the weather stop a flight?', 'Yes. Weather can affect when, and whether, we fly, so we agree a date and keep it flexible.'],
    ],
    related: [['/drone-services', 'All drone services', 'Roof checks from £99, mapping and heritage records.'], ['/video-production-wigan', 'Video production', 'Ground filming and editing to go with your aerial shots.'], ['/journal/drone-photography-for-heritage-buildings', 'Heritage from the air', 'How drone photos help record historic buildings.']],
  },
  {
    path: '/video-production-wigan', crumb: 'Video Production', image: 'pretoria-pit-thumb', type: 'Video production',
    title: 'Video Production & Filming in Wigan',
    desc: 'Video production in Wigan: promos, event films, documentaries and social video, scripted, filmed and edited end to end by a Wigan Community Interest Company.',
    h1: 'Video production & filming in Wigan', eyebrow: 'Video production',
    lead: 'Promos, case-study films, event coverage and documentaries, scripted, filmed and edited end to end. Made in Wigan for businesses, community groups and heritage projects.',
    cta: ['/get-started?need=media', 'Get a video quote', 'Hi TCCN, I’d like to talk about a video.'],
    alt: 'Still from our film about the Pretoria Pit disaster of 1910',
    intro: ['What we make', 'The full job, start to finish', 'Planning and scripting, filming on location, editing, colour, sound, subtitles, and delivery in every format you need for web and social.'],
    cards: [['Promos & business films', 'Show people what you do, in a film they will actually watch to the end.'], ['Events & launches', 'Community events, launches, exhibitions and heritage days across Wigan and the North West.'], ['Documentary & heritage', 'Archive-led films telling the stories of Wigan’s people and places, like our Pretoria Pit tribute.']],
    work: [['pretoria-pit-thumb', 'Still from our Pretoria Pit tribute film']],
    price: 'Send us a brief with what you would like filmed, roughly when, and what you will use it for. We come back within one working day.',
    faqs: [
      ['Do you offer video production in Wigan?', 'Yes. We script, film and edit promos, case-study films, event coverage and documentaries in Wigan and across the North West.'],
      ['Can you film and edit the whole video?', 'Yes. We cover pre-production and scripting, filming, editing, colour grading, sound, subtitles and delivery in the formats you need.'],
      ['Do you film events?', 'Yes. Community events, launches, exhibitions and heritage days, with photo, video, or both.'],
      ['Do you work with charities and community groups?', 'Yes. We work with VCFSE groups, charities and Community Interest Companies across Wigan and Greater Manchester, with fair community pricing where budgets are tight.'],
      ['Can I see a film you have made?', 'Yes. Our 12-minute tribute to the 344 men and boys who died in the Pretoria Pit explosion of 1910 is on our media page.'],
    ],
    related: [['/media', 'Our films & media', 'Watch our work and see photography and podcasting.'], ['/aerial-photography-wigan', 'Aerial photography', 'Add drone shots to your film.'], ['/web-design', 'Web design', 'A website to show your video off.']],
  },
];

export const LOCAL_LINKS = PAGES.map(p => [p.path, p.crumb]);

export function localPages() {
  return PAGES.map(p => {
    const faqs = p.faqs.map(([q, a]) => ({ q, a }));
    const [cta, ctaText, waMsg] = p.cta;
    const body = hero({ eyebrow: p.eyebrow, trail: [[null, p.crumb]], h1: p.h1, lead: p.lead, ctas: btn(cta, ctaText) + waBtn('WhatsApp us', waMsg), image: p.image, alt: p.alt }) + `
<section class="sec"><div class="wrap"><p class="eyebrow">${p.intro[0]}</p><h2>${p.intro[1]}</h2><p class="lead">${p.intro[2]}</p><div class="grid3">${p.cards.map(([h, t]) => card(h, t)).join('')}</div>
<p class="note mt18">${p.price}</p></div></section>
<section class="sec alt"><div class="wrap"><p class="eyebrow">Our work</p><h2>Real work, made in Wigan</h2>${gallery(p.work)}</div></section>
${areas(p.crumb)}
<section class="sec"><div class="wrap narrow"><p class="eyebrow">Why us</p><h2>Every penny goes back into Wigan</h2><p>TCCN is a Community Interest Company. There are no shareholders and no dividends: the surplus funds art workshops for SEND young people and carers, media training, heritage projects and free support for grassroots groups across the Wigan borough.</p>${btn('/about', 'See where the money goes', 'ghost')}</div></section>
${faqBlock(faqs, `${p.crumb}: questions & answers`)}
${related(p.related)}
${ctaBand(`Ready to talk about ${p.crumb.toLowerCase()}?`, 'Tell us what you need. Free quote, no obligation.')}`;
    return { path: p.path, title: p.title, image: p.image, desc: p.desc, body, ld: [faqLd(faqs), crumbs([[p.path, p.crumb]]), service(p.type, p.path)] };
  });
}
