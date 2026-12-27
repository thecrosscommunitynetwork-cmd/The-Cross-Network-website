// Daily posting limits (Steve, 27 Dec 2026): each Facebook page and each YouTube channel gets at most 3 posts a day
// (morning, midday, evening), and LinkedIn gets business adverts only, unless Steve says otherwise.
// For upcoming posts only, this keeps the best 3 per account per day and unticks that one account on the rest,
// so the post still goes out on its other accounts (Instagram, TikTok and so on). Nothing is deleted or posted.
// Run (in sidequest/marketing): node daily-cap.mjs plan   (shows what it would change)
//                               node daily-cap.mjs apply  (changes it)
// Env: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }
const MODE = process.argv[2];
if (!['plan', 'apply'].includes(MODE)) { console.error('Use: node daily-cap.mjs plan|apply'); process.exit(1); }
export const CAP = 3;

const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
  }
};
const db = (await api('')).find(d => d.name === 'magpye-map');
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;

const isStory = (p, s) => s.story === true || /-(s|x)\d+$/.test(p);
const isBusiness = (p, s) => s.brand === 'tccn' || p.startsWith('spost/LinkedIn-');
// Which accounts a post will really use (mirrors the site's posting rules).
function accounts(p, s) {
  const on = s.on || {}, out = [];
  if (on.fb) out.push('fb');
  if (on.fbm) out.push('fbm');
  if (on.yt && s.kind === 'reel' && (s.brand === 'tccn' || isStory(p, s))) out.push(s.brand === 'tccn' ? 'yt:cic' : 'yt:omg');
  if (on.li) out.push('li');
  return out;
}
// Higher keeps first: TCCN's own posts, then specials, then story videos, then picture posts.
const rank = (p, s) => (s.brand === 'tccn' ? 40 : 0) + (/-g\d+$/.test(p) ? 30 : 0) + (/-x\d+$/.test(p) ? 20 : 0) + (/-s\d+$/.test(p) ? 15 : 0) + (s.ok ? 5 : 0);
const slot = when => { const h = new Date(when).getUTCHours(); return h < 11 ? 'morning' : h < 15 ? 'midday' : 'evening'; };
const flagOf = acct => acct.startsWith('yt:') ? 'yt' : acct;

const now = Date.now();
const rows = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0");
const posts = rows.map(r => ({ p: r.path, s: JSON.parse(r.data) }))
  .filter(({ s }) => +s.when > now && !Object.values(s.res || {}).some(r => r && (r.st === 'done' || r.st === 'wait')));
const drop = new Map(); // path -> Set of flags to untick
const note = (p, flag, why) => { (drop.get(p) || drop.set(p, new Set()).get(p)).add(flag); console.log(`${MODE === 'apply' ? 'untick' : 'would untick'} ${flag} on ${p.slice(6)}: ${why}`); };

for (const { p, s } of posts) if ((s.on || {}).li && !isBusiness(p, s)) note(p, 'li', 'LinkedIn is for business adverts only');

const groups = {};
for (const { p, s } of posts) for (const a of accounts(p, s)) if (a !== 'li' || isBusiness(p, s)) (groups[new Date(+s.when).toISOString().slice(0, 10) + ' ' + a] ||= []).push({ p, s });
for (const [key, list] of Object.entries(groups).sort()) {
  if (list.length <= CAP) continue;
  list.sort((a, b) => rank(b.p, b.s) - rank(a.p, a.s) || a.s.when - b.s.when);
  const keep = [], used = new Set();
  for (const x of list) if (keep.length < CAP && !used.has(slot(x.s.when))) { keep.push(x); used.add(slot(x.s.when)); } // one per slot first
  for (const x of list) if (keep.length < CAP && !keep.includes(x)) keep.push(x);
  for (const x of list) if (!keep.includes(x)) note(x.p, flagOf(key.split(' ')[1]), `${key} has ${list.length} posts, keeping ${keep.map(k => k.p.slice(6)).join(', ')}`);
}

if (MODE === 'apply') for (const [p, flags] of drop) {
  const cur = JSON.parse((await q('SELECT data FROM docs WHERE path=?1', [p]))[0].data);
  const on = { ...(cur.on || {}) }; for (const f of flags) on[f] = false;
  await q('UPDATE docs SET data=?2, t=?3 WHERE path=?1', [p, JSON.stringify({ ...cur, on, capped: [...new Set([...(cur.capped || []), ...flags])] }), Date.now()]);
}
console.log(JSON.stringify({ mode: MODE, posts: posts.length, changed: drop.size }));
