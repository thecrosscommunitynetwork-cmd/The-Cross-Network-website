// Prospect and sales tracker (Steve, 27 Dec 2026): the same list staff see in the admin panel (Insights → 💷 Prospects and sales).
//   node deals.mjs report            -> one short plain-English summary (totals, sales this month, follow-ups due, best marketing source)
//   node deals.mjs add <file.json>   -> logs businesses we contacted: [{biz, who?, email?, phone?, svc?, src?, notes?, quote?}]
//                                       Skips any business already in the tracker (same name). Stage starts as "contacted", follow-up in 3 days.
//                                       With st:"todo" (1 Jan 2027) it is a ready-made message Steve still has to send: it waits under
//                                       "To contact" with msg (the message), how (how to send it), fb (their Facebook page), web, script.
// It never emails, posts or contacts anyone; it only reads and writes the tracker. Contact details stay in the database, never in git.
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node deals.mjs report
import fs from 'node:fs';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const [cmd, file] = process.argv.slice(2);
if (!ACCOUNT || !TOKEN || !['report', 'add'].includes(cmd) || (cmd === 'add' && !file)) {
  console.error('Usage: node deals.mjs report | node deals.mjs add <file.json>'); process.exit(1);
}
const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
  }
};
const db = (await api('')).find(d => d.name === DB_NAME);
if (!db) { console.error('Database not found:', DB_NAME); process.exit(1); }
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;

const STAGES = { todo: 'to contact', contacted: 'contacted', quoted: 'quote sent', followup: 'following up', won: 'won', lost: 'not this time' };
const SOURCES = ['Website enquiry', 'LinkedIn', 'Facebook', 'Instagram', 'TikTok', 'YouTube', 'The Magpye Map', 'Outreach email', 'Phone call', 'Flyer or business card', 'Word of mouth', 'Event or in person', 'Other'];
const SERVICES = ['Website', 'Social media automation', 'Drone', 'Photos and video', 'Logo and branding', 'Flyers and business cards', 'Clothing and print', 'Magpye Map', 'Community work', 'Other'];
const ukDay = (n = 0) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const gbp = v => '£' + Math.round(+v || 0).toLocaleString('en-GB');
const value = d => +d.won || +d.quote || 0;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const deals = (await q("SELECT path, data FROM docs WHERE coll='deal' AND del=0")).map(r => ({ id: r.path.slice(5), ...JSON.parse(r.data) }));

if (cmd === 'report') {
  const today = ukDay(), month = today.slice(0, 7), open = d => d.st !== 'won' && d.st !== 'lost';
  const won = deals.filter(d => d.st === 'won'), lost = deals.filter(d => d.st === 'lost');
  const due = deals.filter(d => open(d) && d.next && d.next <= today);
  const bySrc = {};
  for (const d of won) bySrc[d.src || 'Not recorded'] = (bySrc[d.src || 'Not recorded'] || 0) + value(d);
  const best = Object.entries(bySrc).sort((a, b) => b[1] - a[1])[0];
  const newToday = deals.filter(d => ukDay(0) === new Date(d.t || 0).toLocaleDateString('en-CA', { timeZone: 'Europe/London' })).length;
  console.log(JSON.stringify({
    toContact: deals.filter(d => d.st === 'todo').length, contacted: deals.filter(d => d.st !== 'todo').length, newToday, quotes: deals.filter(d => (d.st !== 'contacted' && d.st !== 'todo') || +d.quote > 0).length,
    following: deals.filter(d => d.st === 'followup').length, won: won.length, lost: lost.length,
    salesTotal: gbp(won.reduce((a, d) => a + value(d), 0)),
    salesThisMonth: gbp(won.filter(d => String(d.wonOn || '').startsWith(month)).reduce((a, d) => a + value(d), 0)),
    quotesWaiting: gbp(deals.filter(d => open(d)).reduce((a, d) => a + (+d.quote || 0), 0)),
    winRate: won.length + lost.length ? Math.round(100 * won.length / (won.length + lost.length)) + '%' : '–',
    bestSource: best ? best[0] + ' (' + gbp(best[1]) + ')' : 'no sales yet',
    followUpsDue: due.map(d => d.biz + ' (' + STAGES[d.st] + ')'),
  }, null, 1));
} else {
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(list)) { console.error('The file must hold a list.'); process.exit(1); }
  const have = new Set(deals.map(d => norm(d.biz)));
  let added = 0, skipped = 0;
  for (const x of list) {
    const biz = String(x.biz || '').trim().slice(0, 120);
    if (!biz || have.has(norm(biz))) { skipped++; continue; }
    const email = String(x.email || '').trim().slice(0, 200);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error('Bad email for', biz); skipped++; continue; }
    const now = Date.now(), id = 'd' + now.toString(36) + Math.random().toString(36).slice(2, 6), todo = x.st === 'todo';
    const url = v => /^https:\/\//.test(String(v || '')) ? String(v).slice(0, 300) : '';
    const d = { biz, who: String(x.who || '').slice(0, 80), email, phone: String(x.phone || '').slice(0, 40),
      svc: SERVICES.includes(x.svc) ? x.svc : '', src: SOURCES.includes(x.src) ? x.src : 'Outreach email', st: todo ? 'todo' : 'contacted',
      quote: +x.quote > 0 ? Math.min(1e6, Math.round(+x.quote)) : '', won: '', next: todo ? '' : ukDay(3), notes: String(x.notes || '').slice(0, 2000),
      ...(todo ? { msg: String(x.msg || '').slice(0, 3000), how: String(x.how || '').slice(0, 120), fb: url(x.fb), web: url(x.web), script: String(x.script || '').slice(0, 600) } : {}),
      t: now, u: now, log: [{ t: now, st: todo ? 'todo' : 'contacted' }], by: 'claude' };
    await q("INSERT INTO docs(path, coll, data, t, del, by_user) VALUES(?1, 'deal', ?2, ?3, 0, 'claude')", ['deal/' + id, JSON.stringify(d), now]);
    have.add(norm(biz)); added++;
  }
  console.log(JSON.stringify({ added, skipped }));
}
