// "What do you need?": the TCCN enquiry page (sales funnel). People pick one or more services, leave their details,
// and get a thank-you email (plus two short follow-ups only if they tick the box). Staff see every enquiry in the
// Magpye Map admin panel. Sent to https://themagpyemap.co.uk/api/tccn/lead by start.js. Wording comes from the
// service pages on this site; keep it in step with them.
import { hero, crumbs, faqLd, reviewsBlock, icon, esc } from './lib.mjs';

export const NEEDS = [
  ['websites', 'A website', 'web', 'Bespoke, fast, mobile-first websites with local SEO, for businesses, charities and community groups. Fixed quotes.', '/web-design'],
  ['media', 'Photos and video', 'media', 'Filming, editing and photography for businesses, events and community projects in Wigan.', '/media'],
  ['community', 'Community work', 'heart', 'Drop-ins, TechMates digital help at Hindley Library, volunteering, and workshops shaped around your group.', '/events'],
  ['apparel', 'Clothing and print', 'print', 'Custom tote bags, t-shirts, workwear, signage, flyers and branding, designed and printed in Wigan.', '/design-print'],
  ['roots', 'Roots: family heritage', 'tree', 'Surname history certificates from £29.99 plus postage: your name’s meaning and origins, ready to frame.', '/roots'],
  ['drone', 'Drone and aerial work', 'drone', 'Roof checks, aerial photography, video, mapping and heritage documentation across the North West.', '/drone-services'],
  ['map', 'The Magpye Map', 'pin', 'Our free interactive heritage map of Wigan and the North West. Ask about featuring your place or business.', 'https://themagpyemap.co.uk/'],
  ['other', 'Something else', 'spark', 'Not sure, or it isn’t listed? Tick this and tell us your idea.', '/contact'],
];
export const WHEN = [['', 'Choose one (optional)'], ['asap', 'As soon as possible'], ['month', 'In the next month'], ['quarter', 'In the next three months'], ['looking', 'Just looking for now']];

const FAQ = [
  ['Does it cost anything to ask?', 'No. Sending an enquiry is free and doesn’t commit you to anything. We reply with what we can do and, where it applies, a fixed quote.'],
  ['What happens after I send it?', 'You get a thank-you email straight away, and one of the team replies to your email address. If you tick the box, we also send two short follow-up emails over the next week. You can stop them with one click.'],
  ['Who are The Cross Community Network?', 'A Community Interest Company in Wigan. We combine creative and technical services with community support, wellbeing and heritage work. Profits go back into our Art, Media and Heritage projects.'],
];

export function startPage() {
  const tiles = NEEDS.map(([k, t, ic, d, u]) => `<label class="need"><input type="checkbox" name="needs" value="${k}"><span class="need-in">${icon(ic)}<b>${t}</b><small>${esc(d)}</small></span></label>`).join('');
  const body = hero({ eyebrow: 'Start here', trail: [[null, 'What do you need?']], h1: 'What do you need?', lead: 'Pick everything that fits, tell us a little, and a real person from our Wigan team will reply. It’s free to ask.' }) + `
<section class="sec"><div class="wrap">
<form class="cform lead-f" data-lead novalidate>
<p class="lead-step" data-lead-step aria-live="polite" hidden></p>
<fieldset data-lead-1><legend>Pick what you need (as many as you like)</legend><div class="needs">${tiles}</div>
<div class="ctas" data-lead-nextbox hidden><button class="btn" type="button" data-lead-next>Next: your details ${icon('arrow')}</button></div>
<p class="form-err" data-lead-err1 role="alert" hidden></p></fieldset>
<fieldset data-lead-2><legend>Your details</legend>
<p class="lead-picked" data-lead-picked hidden><span></span> <button class="link-btn" type="button" data-lead-back>Change</button></p>
<div class="lead-g"><label>First name<input name="first" autocomplete="given-name" maxlength="40" required></label>
<label>Email<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="30"></label></div>
<label>When do you need it?<select name="when">${WHEN.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
<label>Anything we should know? (optional)<textarea name="msg" rows="4" maxlength="1000" placeholder="What, roughly when, and anything that helps."></textarea></label>
<label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
</fieldset>
<fieldset data-lead-3><legend>Send it</legend>
<label class="tick"><input type="checkbox" name="follow"><span>Send me two short follow-up emails about what you can do (you can stop them any time)</span></label>
<label class="tick"><input type="checkbox" name="agree" required><span>I agree to the <a href="/privacy">privacy policy</a>. We keep your enquiry so we can reply.</span></label>
<div class="ctas"><button class="btn" type="submit">${icon('arrow')} Send my enquiry</button></div>
<p class="note">Free to ask, no obligation. A real person replies, usually within one working day.</p>
<p class="form-err" data-lead-err2 role="alert" hidden></p></fieldset>
</form>
<div class="cform lead-done" data-lead-done hidden tabindex="-1"><p class="eyebrow">Enquiry sent</p><h2 data-lead-thanks>Thank you!</h2>
<p>We’ve got your enquiry and one of the team will reply by email. <span data-lead-mailed>We’ve emailed you a copy too: check your junk folder if you can’t see it.</span></p>
<h3>While you wait</h3>
<ul class="ticks"><li>${icon('chat')}<span><b>In a hurry?</b> <a data-lead-wa href="https://wa.me/447863617999" rel="noopener">Message us on WhatsApp</a> and mention your enquiry.</span></li>
<li>${icon('pin')}<span><b>Explore Wigan’s hidden history.</b> <a href="https://themagpyemap.co.uk/">Open The Magpye Map</a>, our free heritage map.</span></li>
<li data-join-li>${icon('heart')}<span><b>Join the network, free.</b> Events, funding tips and membership of The Magpye Map. <button class="link-btn" type="button" data-join-open>Join now</button></span></li></ul></div>
<p class="note lead-alt">Prefer to talk? <a href="/contact">Message us on WhatsApp or email</a>.</p>
</div></section>
${reviewsBlock()}
<section class="sec alt"><div class="wrap narrow"><h2>Questions</h2>${FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<script src="/start.js?v=__V__" defer></script>`;
  return {
    path: '/get-started', bodyClass: 'enq', title: 'What Do You Need? Websites, Print, Drone and More in Wigan',
    desc: 'Tell The Cross Community Network what you need: a website, clothing and print, drone work, Roots heritage certificates, community work or the Magpye Map. Free to ask.',
    body, ld: [crumbs([['/get-started', 'What do you need?']]), faqLd(FAQ)],
  };
}
