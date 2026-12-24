// "Money made simple": an interactive money explainer for young people, linked from the footer.
// The sliders and charts are drawn by /money.js; styles in /money.css (the site's CSP allows only our own files).
import { crumbs, faqLd, esc } from './lib.mjs';

// The account guide. risk: 1 (very safe) to 5 (can fall a lot). Kept simple for young readers; check rules before relying on them.
const GROUPS = [['everyday', 'Everyday', '#2f6fe4'], ['save', 'Savings', '#14a3a3'], ['isa', 'Tax-free ISAs', '#7b4fd6'], ['pension', 'Pensions', '#1b8a4c'], ['invest', 'Investing', '#e0473a']];
const ACCOUNTS = [
  ['everyday', 'Current account', 'The account your wages or pocket money go into. Comes with a debit card for spending and paying bills. Usually pays little or no interest.', 'Often from 11 (teen accounts), 18 for a full account', 'Any time', 1, 'Yes, up to £120,000 per person per bank'],
  ['save', 'Easy-access savings', 'A savings account you can pay into and take out of whenever you like. Pays interest, but usually less than accounts that lock your money away.', 'Any age (under 16s with a parent)', 'Any time', 1, 'Yes, up to £120,000 per person per bank'],
  ['save', 'Regular saver', 'You promise to pay in a set amount each month, often for a year. In return the interest rate is often higher. Good for building the saving habit.', 'Varies by bank', 'Usually after the term; some limit withdrawals', 1, 'Yes, up to £120,000 per person per bank'],
  ['save', 'Notice account', 'You have to tell the bank in advance (for example 30 to 120 days) before taking money out. The wait usually earns a better rate.', 'Usually 16 or 18+', 'After the notice period', 1, 'Yes, up to £120,000 per person per bank'],
  ['save', 'Fixed-rate savings (bond)', 'You lock money away for a set time, like 1 to 5 years, at a fixed rate. You usually can’t take it out early, or you pay a penalty.', 'Usually 16 or 18+', 'At the end of the term', 1, 'Yes, up to £120,000 per person per bank'],
  ['save', 'Premium Bonds', 'Run by NS&I, which is backed by the government. Instead of interest, each £1 bond goes into a monthly prize draw, from £25 up to £1 million. You might win nothing.', 'Buy your own from 16; parents can buy for under 16s', 'Any time', 1, 'Yes, 100% backed by HM Treasury'],
  ['isa', 'Cash ISA (easy-access or fixed)', 'A savings account where the interest is tax-free. Easy-access lets you take money out; fixed locks it for a better rate. Counts towards your £20,000 yearly ISA allowance.', 'Adults (check the rules for 16 and 17-year-olds)', 'Easy-access: any time. Fixed: end of term', 1, 'Yes, up to £120,000 per person per bank'],
  ['isa', 'Stocks & shares ISA', 'Your money is invested in shares, bonds or funds, and any growth or income is tax-free. It can go down as well as up, so it suits 5 years or more.', '18+', 'Any time, but the value changes', 4, 'Not against falls in value'],
  ['isa', 'Lifetime ISA', 'Save up to £4,000 a year and the government adds 25% (up to £1,000). For your first home (up to £450,000) or after 60. Take it out for anything else and you pay a 25% charge.', 'Open between 18 and 39', 'First home or age 60', 2, 'Cash version yes; shares version not against falls'],
  ['isa', 'Junior ISA', 'A tax-free account for under-18s, opened by a parent or guardian. Anyone can pay in, up to £9,000 a year in total. Cash or investments. It becomes yours at 18.', 'Under 18', 'At 18 (then it’s yours)', 2, 'Cash version yes; shares version not against falls'],
  ['pension', 'Workplace pension', 'When you work, your employer usually signs you up. You pay in, your employer pays in too (at least 3% of qualifying earnings), and the government adds tax relief. Free money: don’t opt out without thinking.', 'Automatic from 22 if you earn over £10,000; you can ask to join from 16', 'From 55 (57 from April 2028)', 3, 'Depends on the scheme; investments can fall'],
  ['pension', 'SIPP (self-invested personal pension)', 'A pension you open and choose the investments for yourself. Pay in £80 and the government usually tops it up to £100. Great for the very long term.', '18+ (a Junior SIPP can be opened by a parent)', 'From 55 (57 from April 2028)', 4, 'Not against falls in value'],
  ['pension', 'Junior SIPP', 'A pension a parent opens for a child. Up to £2,880 a year paid in becomes £3,600 with government top-up. Can’t be touched until pension age, so it has decades to grow.', 'Under 18', 'From 57 (pension age)', 4, 'Not against falls in value'],
  ['invest', 'Shares (stocks)', 'A tiny slice of one company. If the company does well, your share can rise in value and may pay dividends. If it does badly, you can lose money.', 'Usually 18+, or inside a Junior ISA', 'Sell any time the market is open', 5, 'Not against falls in value'],
  ['invest', 'Bonds and gilts', 'A loan to a government or company that pays you interest and gives your money back on a set date. Gilts are UK government bonds. Usually steadier than shares.', 'Usually 18+, or inside an ISA or pension', 'At the end date, or sell earlier (price may differ)', 2, 'Not against falls in value'],
  ['invest', 'Funds and index funds', 'One pot of money from lots of people, spread over many investments. An index fund simply copies a list, like the 100 biggest UK companies, so fees are often low.', 'Usually 18+, or inside a Junior ISA', 'Sell any time, value changes daily', 3, 'Not against falls in value'],
  ['invest', 'ETFs (exchange-traded funds)', 'A fund you buy and sell like a share during the day. One ETF can hold hundreds of companies or bonds, so your money is spread out.', 'Usually 18+, or inside a Junior ISA', 'Sell any time the market is open', 3, 'Not against falls in value'],
];
const RISK = ['', 'Very safe', 'Low', 'Medium', 'Higher', 'Can fall a lot'];


const FAQ = [
  { q: 'What is an ISA?', a: 'An Individual Savings Account: a wrapper that keeps the interest or growth on your money free of tax. Adults can put in up to £20,000 each tax year in total across their ISAs.' },
  { q: 'What does compound interest mean?', a: 'You earn interest on your money, then next time you also earn interest on that interest. Over many years this snowball makes a big difference, which is why starting early helps so much.' },
  { q: 'Is my money safe in a bank?', a: 'Money in UK-authorised banks and building societies is protected by the Financial Services Compensation Scheme (FSCS) up to £120,000 per person, per bank, if the bank fails. Investments can still go down in value; that is not covered.' },
  { q: 'Where can I get free money help?', a: 'MoneyHelper is a free service backed by the government. You can read guides, use their tools, or talk to someone. This page is a simple guide, not financial advice.' },
];

// Featured Plum referral (Steve, 20 Dec 2026): shown for 17 days, hidden from 7 Jan 2027.
const FEAT_UNTIL = Date.UTC(2027, 0, 7);

export function moneyPage() {
  const col = g => GROUPS.find(x => x[0] === g)[2];
  const card = ([g, name, what, age, access, risk, prot]) => `<article class="acc" data-g="${g}" data-c="${col(g)}"><p class="acc-g"><span class="jar" aria-hidden="true"><i></i></span>${esc(GROUPS.find(x => x[0] === g)[1])}</p><h3>${esc(name)}</h3><p>${esc(what)}</p>
<dl><div><dt>Who can have one</dt><dd>${esc(age)}</dd></div><div><dt>Get your money</dt><dd>${esc(access)}</dd></div><div><dt>Risk</dt><dd><span class="meter" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= risk ? 'on' : ''}"></i>`).join('')}</span>${RISK[risk]}</dd></div><div><dt>Protected if the firm fails?</dt><dd>${esc(prot)}</dd></div></dl></article>`;
  const body = `<link rel="stylesheet" href="/money.css?v=__V__">
${Date.now() < FEAT_UNTIL ? `<section class="mfeat" data-until="${FEAT_UNTIL}" aria-label="Featured app"><div class="wrap mfeat-in">
<p class="mfeat-tag">⭐ Featured app</p>
<div class="mfeat-txt"><p class="mfeat-name">Plum</p><p>An app that helps you save, gives you pots to invest in, and helps you track your spending.</p>
<p class="mfeat-small">For over-18s. Investments can fall as well as rise. This is a referral link, so TCCN may get a reward if you join. It isn’t financial advice.</p></div>
<a class="btn mfeat-btn" href="https://withplum.com/referral?referralCode=hPy5Eev6E1" target="_blank" rel="sponsored noopener">Try Plum</a>
</div></section>` : ''}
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

<section class="sec mpots" id="accounts"><div class="wrap">
<h2>Every kind of account, explained</h2>
<p class="lead">Different pots do different jobs. Pick a group, or see them all.</p>
<div class="chips" role="group" aria-label="Show accounts"><button type="button" class="chip" data-f="all" aria-pressed="true">All</button>${GROUPS.map(([g, n, c]) => `<button type="button" class="chip" data-f="${g}" data-c="${c}" aria-pressed="false">${n}</button>`).join('')}</div>
<div class="accs" id="accs">${ACCOUNTS.map(card).join('')}</div>
<p class="note">Adults can put up to £20,000 a year into ISAs in total. From 6 April 2027 the government plans to limit cash ISAs to £12,000 of that for under-65s. Savings protection is through the Financial Services Compensation Scheme (FSCS). Rules and limits change, so always check before you open an account.</p>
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
    path: '/money', title: 'Money Made Simple: Saving, ISAs and Pensions Explained', desc: 'Free interactive money guide for young people in the UK. Move the sliders to see how saving early grows, and learn how ISAs, pensions, shares, bonds and ETFs work.', body,
    ld: [crumbs([['/money', 'Money made simple']]), faqLd(FAQ), { '@context': 'https://schema.org', '@type': 'LearningResource', name: 'Money Made Simple', url: 'https://thecrossnetwork.co.uk/money', inLanguage: 'en-GB', isAccessibleForFree: true, learningResourceType: 'Interactive guide', educationalLevel: 'Beginner', audience: { '@type': 'EducationalAudience', educationalRole: 'student' }, teaches: ['Compound interest', 'Saving early', 'Inflation', 'ISAs', 'Junior ISA', 'Lifetime ISA', 'Pensions', 'SIPP', 'Shares', 'Bonds', 'ETFs'], provider: { '@type': 'Organization', name: 'The Cross Community Network CIC', url: 'https://thecrossnetwork.co.uk/' } }],
  };
}
