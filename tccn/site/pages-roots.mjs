// Roots: family history pathway (coming soon).
import { icon, hero, btn, waBtn, ctaBand, faqBlock, faqLd, crumbs, EMAIL } from './lib.mjs';

export const ROOTS_FAQ = [
  { q: 'What is TCCN Roots?', a: 'Roots is our family history pathway. We help people trace their family tree using records on Ancestry and FamilySearch, grave records and local archives, working with experienced historians. It is coming soon: join the waiting list and we’ll let you know when it opens.' },
  { q: 'How far back can a family tree go?', a: 'It depends on the family and the records that survive. Most English trees can be traced through census, parish and civil records to the 1700s or earlier. Our own Cross family tree goes back to the 10th century, but every family is different and we’ll be honest about what the records can show.' },
  { q: 'What do I need to get started?', a: 'Whatever you already know: names, rough dates and places, old photos, certificates, family stories. Even one grandparent’s name and town is enough to begin.' },
  { q: 'Do I need my own Ancestry or FamilySearch account?', a: 'No. We do the searching for you. FamilySearch is free to use, and if you already have an Ancestry account we can work with your existing tree.' },
  { q: 'Can you find where an ancestor is buried?', a: 'Often, yes. We volunteer on Find a Grave, which records memorials and burial places around the world, and we can search cemetery and parish burial records too. Where we can, we can visit and photograph a grave or memorial for you.' },
  { q: 'How much will family history research cost?', a: 'Prices will be confirmed when Roots launches. Join the waiting list and we’ll send you the details first. As a Community Interest Company, any profit goes back into our community and heritage projects.' },
];

const TIMELINE = [
  ['10th century', 'The earliest generation we have traced in the Cross family tree.'],
  ['1123', 'Stephen, later King of England, founds the Abbey of St Mary of Furness for Savigniac monks.'],
  ['1147', 'Furness becomes a Cistercian abbey, growing into the second richest Cistercian house in England.'],
  ['1537', 'The abbey is surrendered to Henry VIII during the Dissolution of the Monasteries.'],
  ['Today', 'Our research links the Cross family directly with our ancestral home at Furness Abbey, near Barrow-in-Furness.'],
];

// Decorative family tree: generations branching upward, drawn in as you scroll.
const treeArt = () => {
  const gens = [[200], [120, 280], [70, 170, 230, 330], [40, 100, 140, 200, 230, 290, 310, 360]];
  const y = i => 340 - i * 95;
  let lines = '', dots = '';
  gens.forEach((row, i) => row.forEach((x, j) => {
    dots += `<circle cx="${x}" cy="${y(i)}" r="${i === 0 ? 11 : 8 - i}" />`;
    if (i) { const px = gens[i - 1][Math.floor(j / 2)]; lines += `M${px} ${y(i - 1)} C${px} ${y(i) + 45} ${x} ${y(i) + 45} ${x} ${y(i)} `; }
  }));
  return `<svg class="roots-tree" viewBox="0 0 400 380" role="img" aria-label="A family tree branching back through the generations"><path d="${lines}" pathLength="1"/><g>${dots}</g></svg>`;
};

export function rootsPage() {
  const body = hero({
    eyebrow: 'Roots · Family history · Coming soon', trail: [[null, 'Roots']],
    h1: 'Roots: find where your story began',
    lead: 'Family history research with Ancestry, FamilySearch, grave records and local archives, working alongside experienced historians. Our own pathway started with hours of research and led us back to the 10th century.',
    ctas: waBtn('Join the waiting list', 'Hi TCCN, please add me to the Roots family history waiting list.', '') + btn('#our-story', 'Read our story', 'ghost'),
  }) + `
<section class="sec" id="our-story"><div class="wrap split">
<div><p class="eyebrow">Our pathway · The Cross family</p><h2>The Cross family: from a few names to the 10th century</h2>
<p>Roots began with our own family, the Crosses. Hours of research through census returns, parish registers and family records, and our time volunteering on Find a Grave, turned a handful of Cross family names into a tree that reaches back to the 10th century.</p>
<p>Following those branches led us somewhere special: a direct link between the Cross family and our ancestral home at <b>Furness Abbey, in Barrow-in-Furness</b>. Knowing your own family is part of a story that old is a feeling we want to help other people find.</p>
<ul class="stack">${['Hours of hands-on research', 'Volunteers on Find a Grave', 'Family tree traced to the 10th century', 'Teaming up with experienced historians (coming soon)'].map(x => `<li>${icon('check')}${x}</li>`).join('')}</ul></div>
<figure class="roots-art">${treeArt()}<figcaption>Every generation doubles the number of stories behind you.</figcaption></figure>
</div></section>
<section class="sec alt"><div class="wrap narrow"><p class="eyebrow">Furness Abbey</p><h2>Our ancestral home</h2>
<ol class="tl">${TIMELINE.map(([d, t]) => `<li><b>${d}</b><p>${t}</p></li>`).join('')}</ol>
<p class="note">Furness lay in the historic county of Lancashire until 1974. The abbey ruins are now cared for by English Heritage.</p></div></section>
<section class="sec"><div class="wrap"><p class="eyebrow">Coming soon</p><h2>How we’ll help you trace your roots</h2>
<div class="grid3">${[
    ['Family tree research', 'We search Ancestry, FamilySearch, census, parish and civil records to build your tree, generation by generation.'],
    ['Graves & memorials', 'Using Find a Grave, cemetery and burial records, we find where ancestors rest, and can visit and photograph graves.'],
    ['Working with historians', 'We’re teaming up with experienced historians for the hard cases: brick walls, old handwriting and early records.'],
    ['Wigan & Lancashire roots', 'Mining, mill and parish records from Wigan and Lancashire, connected with The Magpye Map’s local history.'],
    ['Ancestral places from the air', 'Drone photography and video of the villages, churches and homes your family knew, as a keepsake.'],
    ['Your tree, beautifully printed', 'Family trees designed and printed as posters, books or framed gifts by our Design & Print team.'],
  ].map(([h, p]) => `<article class="card"><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
<p class="note">Ancestry, FamilySearch and Find a Grave are the names and trademarks of their owners. TCCN is independent and isn’t affiliated with or endorsed by them.</p></div></section>
<section class="sec alt"><div class="wrap split"><div><p class="eyebrow">Be first in line</p><h2>Join the Roots waiting list</h2>
<p>Tell us a name, a place, or a family story you’ve always wondered about. We’ll let you know as soon as Roots opens, and share the prices first.</p>
<div class="ctas">${waBtn('Join on WhatsApp', 'Hi TCCN, please add me to the Roots family history waiting list. The family I’d love to trace is: ', '')}${btn(`mailto:${EMAIL}?subject=${encodeURIComponent('Roots waiting list')}`, 'Join by email', 'ghost')}</div></div>
<ul class="stack">${['A grandparent’s name and town is enough to start', 'Old photos, certificates and family stories all help', 'Workshops on starting your own family tree are planned too'].map(x => `<li>${icon('heart')}${x}</li>`).join('')}</ul></div></section>
${faqBlock(ROOTS_FAQ, 'Roots: questions & answers')}
${ctaBand('Where does your story begin?', 'Join the waiting list and we’ll help you find out.')}`;
  return {
    path: '/roots', title: 'Roots: Family History Research', image: 'og-default',
    desc: 'Family history research with Ancestry, FamilySearch and Find a Grave records, working with historians. Coming soon from TCCN, whose own Cross family tree reaches Furness Abbey and the 10th century.',
    body, ld: [faqLd(ROOTS_FAQ), crumbs([['/roots', 'Roots']])],
  };
}
