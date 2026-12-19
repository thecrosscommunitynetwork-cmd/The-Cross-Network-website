// "Money made simple": an interactive money explainer for young people, linked from the footer.
// The sliders and charts are drawn by /money.js; styles in /money.css (the site's CSP allows only our own files).
import { crumbs, faqLd, esc } from './lib.mjs';

const POTS = [
  ['bank', 'Bank account', '#2f6fe4', 'Everyday money', 'Where your pay or pocket money lands. Easy to spend with a card. Usually pays little or no interest.', 'Any time', 'Very low', 'Spending money and bills'],
  ['easy', 'Easy-access (open) cash ISA', '#14a3a3', 'Save and still reach it', 'A savings pot that pays interest, and the interest is tax-free. You can usually take money out when you need it.', 'Any time (check the rules)', 'Very low', 'An emergency fund: aim for a few months of costs'],
  ['fixed', 'Fixed-rate cash ISA', '#7b4fd6', 'Lock it in for a better rate', 'You agree to leave the money for a set time (often 1 to 5 years) and get a fixed interest rate. Taking it out early usually costs a penalty.', 'At the end of the term', 'Very low', 'Money you won’t need for a while'],
  ['ss', 'Stocks & shares ISA', '#e0473a', 'Invest, tax-free', 'Your money buys investments like shares, bonds and funds. Any growth is tax-free. It can go up and down, so it suits 5+ years.', 'Any time, but the value changes', 'Medium to high', 'Long-term goals'],
  ['lisa', 'Lifetime ISA', '#f2a91f', 'A boost for your first home', 'Age 18 to 39 to open. Put in up to £4,000 a year and the government adds 25% (up to £1,000 a year). For a first home or after age 60, or you pay a 25% charge to take it out.', 'First home or age 60', 'Low or medium (cash or shares)', 'Saving for a first home'],
  ['jisa', 'Junior ISA', '#ef6aa8', 'For under-18s', 'Opened by a parent or guardian. Family can put in up to £9,000 a year. It becomes yours at 18.', 'At 18', 'Low or medium (cash or shares)', 'Giving young people a head start'],
  ['sipp', 'SIPP (a pension you choose)', '#1b8a4c', 'Money for later life', 'A self-invested personal pension. If you pay in £80, the government usually adds £20. You can’t take it out until age 55 (57 from April 2028).', 'From 55 (57 from 2028)', 'Medium to high', 'Retirement, a long way off'],
];

const FAQ = [
  { q: 'What is an ISA?', a: 'An Individual Savings Account: a wrapper that keeps the interest or growth on your money free of tax. Adults can put in up to £20,000 each tax year in total across their ISAs.' },
  { q: 'What does compound interest mean?', a: 'You earn interest on your money, then next time you also earn interest on that interest. Over many years this snowball makes a big difference, which is why starting early helps so much.' },
  { q: 'Is my money safe in a bank?', a: 'Money in UK-authorised banks and building societies is protected by the Financial Services Compensation Scheme (FSCS) up to £120,000 per person, per bank, if the bank fails. Investments can still go down in value; that is not covered.' },
  { q: 'Where can I get free money help?', a: 'MoneyHelper is a free service backed by the government. You can read guides, use their tools, or talk to someone. This page is a simple guide, not financial advice.' },
];

export function moneyPage() {
  const pot = ([id, name, col, tag, what, when, risk, best]) => `<button class="pot" type="button" data-pot="${id}" data-c="${col}" aria-pressed="false"><span class="jar" aria-hidden="true"><i></i></span><b>${esc(name)}</b><small>${esc(tag)}</small></button>`;
  const potInfo = POTS.map(([id, name, col, tag, what, when, risk, best]) => `<div class="potinfo" data-for="${id}" data-c="${col}" hidden><h3>${esc(name)}</h3><p>${esc(what)}</p><dl><div><dt>Get your money</dt><dd>${esc(when)}</dd></div><div><dt>Risk</dt><dd>${esc(risk)}</dd></div><div><dt>Good for</dt><dd>${esc(best)}</dd></div></dl></div>`).join('');
  const body = `<link rel="stylesheet" href="/money.css?v=__V__">
<section class="mhero"><div class="wrap mhero-in">
<div class="mintro"><nav class="bc" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span aria-current="page">Money made simple</span></nav>
<h1>Money made simple</h1>
<p class="lead">Small amounts saved early can grow into big amounts later. Move the sliders and watch it happen.</p>
<div class="ctl">
<label for="mAmt">I save each month <output id="oAmt">£50</output></label><input id="mAmt" type="range" min="5" max="500" step="5" value="50">
<label for="mYrs">For this many years <output id="oYrs">20</output></label><input id="mYrs" type="range" min="1" max="50" step="1" value="20">
<label for="mRate">Growth each year <output id="oRate">4%</output></label><input id="mRate" type="range" min="0" max="10" step="0.5" value="4">
</div>
<p class="note">Growth rates here are examples. Real rates change, and investments can fall as well as rise.</p></div>
<div class="growcard" aria-live="polite"><p class="big"><span>You’d have</span><b id="gTotal">£0</b></p>
<p class="split"><span class="k-in">You put in <b id="gIn">£0</b></span><span class="k-gr">Growth <b id="gGr">£0</b></span></p>
<div class="bars" id="gBars" role="img" aria-label="Your money each year"></div></div>
</div></section>

<section class="sec mrace"><div class="wrap">
<h2>Start early, finish ahead</h2>
<p class="lead">Two friends each save the same each month until they’re 60. One starts at <output id="oA">18</output>, the other at <output id="oB">30</output>. Drag to change their ages.</p>
<div class="ctl two"><label for="rA">First friend starts at <output id="oA2">18</output></label><input id="rA" type="range" min="16" max="40" value="18">
<label for="rB">Second friend starts at <output id="oB2">30</output></label><input id="rB" type="range" min="16" max="55" value="30"></div>
<div class="race" id="race"></div>
<p class="note">Uses your monthly amount and growth rate from the top of the page.</p>
</div></section>

<section class="sec mshrink"><div class="wrap">
<h2>Why money left under the bed shrinks</h2>
<p class="lead">Prices usually go up a little every year. That’s called inflation. If your money doesn’t grow, it buys less over time.</p>
<div class="ctl two"><label for="iYrs">Years from now <output id="oI">10</output></label><input id="iYrs" type="range" min="0" max="40" value="10">
<label for="iRate">Prices rise each year by <output id="oIR">3%</output></label><input id="iRate" type="range" min="0" max="8" step="0.5" value="3"></div>
<div class="shrink"><div class="note10"><span>£100 today</span><b>£100</b></div><div class="arrow" aria-hidden="true">→</div><div class="note10 later" id="iNote"><span>buys what this buys now</span><b id="iVal">£74</b></div></div>
</div></section>

<section class="sec mpots"><div class="wrap">
<h2>Different pots for different jobs</h2>
<p class="lead">Tap a pot to see what it’s for.</p>
<div class="pots">${POTS.map(pot).join('')}</div>
<div class="potbox">${potInfo}</div>
<p class="note">Adults can put up to £20,000 a year into ISAs in total. From 6 April 2027, the government plans to limit cash ISAs to £12,000 of that for under-65s. Rules change, so always check before you open one.</p>
</div></section>

<section class="sec minvest"><div class="wrap">
<h2>Shares, bonds and ETFs, explained with pizza</h2>
<div class="ways">
<article data-c="#e0473a"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#f6c453"/><circle cx="60" cy="60" r="42" fill="#e0473a"/><path d="M60 60 L60 10 A50 50 0 0 1 103 35 Z" fill="#fff4d6" stroke="#b5791c" stroke-width="3"/></svg><h3>Shares (stocks)</h3><p>A company is like a pizza. A share is one slice. Own a slice and you own a tiny bit of the company. If it does well, your slice can be worth more, and some pay you a share of the profit (a dividend). If it does badly, your slice can lose value.</p></article>
<article data-c="#1b8a4c"><svg viewBox="0 0 120 120" aria-hidden="true"><rect x="18" y="26" width="84" height="64" rx="8" fill="#e9f6ee" stroke="#1b8a4c" stroke-width="4"/><path d="M32 46h56M32 60h40M32 74h24" stroke="#1b8a4c" stroke-width="5" stroke-linecap="round"/><circle cx="86" cy="76" r="10" fill="#f2a91f"/></svg><h3>Bonds</h3><p>A bond is an IOU. You lend money to a government or company. They pay you interest and give the money back on a set date. Usually steadier than shares, but they usually grow less.</p></article>
<article data-c="#2f6fe4"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M16 50h88l-8 50H24z" fill="#2f6fe4"/><circle cx="36" cy="42" r="12" fill="#e0473a"/><circle cx="58" cy="38" r="13" fill="#f2a91f"/><circle cx="82" cy="42" r="12" fill="#1b8a4c"/><circle cx="48" cy="30" r="9" fill="#ef6aa8"/><circle cx="70" cy="28" r="9" fill="#7b4fd6"/></svg><h3>ETFs (funds)</h3><p>An ETF (exchange-traded fund) is a basket holding lots of shares or bonds at once, sometimes hundreds. One buy spreads your money out, so one company doing badly hurts less. Many have low fees.</p></article>
</div>
<div class="basket">
<h3>Why spreading out helps</h3>
<p>Press the button to see one made-up year. Each dot is a company: some go up, some go down. Compare owning just one with owning the whole basket.</p>
<button class="btn" type="button" id="bRoll">Play a year</button>
<div class="dots" id="bDots" aria-hidden="true"></div>
<p class="bres" id="bRes" aria-live="polite"></p>
<p class="note">A made-up example to show the idea, not real company results.</p>
</div>
</div></section>

<section class="sec mtips"><div class="wrap narrow">
<h2>Five money habits worth starting now</h2>
<ol class="habits"><li><b>Pay yourself first.</b> When money comes in, move a bit to savings before you spend.</li><li><b>Build a safety pot.</b> Keep some cash you can reach for emergencies before you invest.</li><li><b>Start small, start early.</b> Time does more of the work than the amount.</li><li><b>Spread it out.</b> Don’t put everything into one company or one idea.</li><li><b>Watch the fees.</b> A small yearly fee adds up over many years.</li></ol>
<div class="help"><h3>Free help</h3><p><a href="https://www.moneyhelper.org.uk" rel="noopener">MoneyHelper</a> (moneyhelper.org.uk) is free and backed by the government. This page is a simple guide to help you learn. It isn’t financial advice.</p></div>
<div class="faq">${FAQ.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</div></section>
<script src="/money.js?v=__V__" defer></script>`;
  return {
    path: '/money', title: 'Money Made Simple', desc: 'A free, interactive guide for young people: how saving early grows, ISAs, pensions, shares, bonds and ETFs explained simply.', body,
    ld: [crumbs([['/money', 'Money made simple']]), faqLd(FAQ)],
  };
}
