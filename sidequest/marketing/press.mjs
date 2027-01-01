// Journalist requests from Qwoted (Steve, 17 Dec 2026). The morning routine (marketing/PRESS.md) searches Qwoted on
// Steve's PC, writes a pitch for the best matches and saves them here. They wait in the admin panel's
// "📰 Journalist requests" box. Nothing is sent to a journalist unless Steve ticks "Send" and presses OKAY.
//   node press.mjs save <file.json>  -> [{qid, title, outlet, deadline, url, pitch, site, why}] saved as press/q-<qid> (new ones only)
//   node press.mjs approved          -> JSON list of pitches Steve approved, for qwoted_pitch.py --send
//   node press.mjs sent <id>         -> marks one as sent
//   node press.mjs fail <id> "<why>" -> marks one as not sent, with the reason shown in the panel
//   node press.mjs prune             -> removes old decided ones (30 days) and unanswered ones past their deadline
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node press.mjs approved
import fs from 'node:fs';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const DAY = 864e5;
const clean = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
export function tidy(list) {
  const seen = new Set(), out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const qid = clean(x.qid, 80).replace(/[^A-Za-z0-9_-]/g, '');
    const url = clean(x.url, 300);
    if (!qid || seen.has(qid) || !/^https:\/\/app\.qwoted\.com\//.test(url)) continue;
    seen.add(qid);
    const dl = typeof x.deadline === 'number' ? x.deadline : Date.parse(x.deadline || '');
    out.push({ qid, title: clean(x.title, 200), outlet: clean(x.outlet, 120), deadline: Number.isFinite(dl) ? dl : null, url,
      pitch: clean(x.pitch, 3000), site: clean(x.site, 60), why: clean(x.why, 160) });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, arg, why] = process.argv.slice(2);
  if (!ACCOUNT || !TOKEN || !['save', 'approved', 'sent', 'fail', 'prune'].includes(cmd)) { console.error('Usage: node press.mjs save <file> | approved | sent <id> | fail <id> "<why>" | prune'); process.exit(1); }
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
  const db = (await api('')).find(d => d.name === 'magpye-map');
  const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
  const put = (path, d) => q("INSERT INTO docs (path, coll, data, t, del, by_user) VALUES (?1, 'press', ?2, ?3, 0, 'press') ON CONFLICT(path) DO UPDATE SET data=?2, t=?3, del=0", [path, JSON.stringify(d), Date.now()]);
  const all = (await q("SELECT path, data, t FROM docs WHERE coll='press' AND del=0")).map(r => ({ path: r.path, t: r.t, ...JSON.parse(r.data || '{}') }));
  const one = id => all.find(x => x.path === 'press/' + id);
  if (cmd === 'save') {
    const have = new Set((await q("SELECT path FROM docs WHERE coll='press'")).map(r => r.path)); // never re-add skipped or removed ones
    let n = 0;
    for (const x of tidy(JSON.parse(fs.readFileSync(arg, 'utf8')))) {
      const path = 'press/q-' + x.qid;
      if (have.has(path)) continue;
      await put(path, { ...x, status: 'new', found: Date.now() }); n++;
    }
    console.log(`Saved ${n} new request(s).`);
  } else if (cmd === 'approved') {
    console.log(JSON.stringify(all.filter(x => x.status === 'approved').map(x => ({ id: x.path.slice(6), qid: x.qid, url: x.url, pitch: x.pitch, title: x.title }))));
  } else if (cmd === 'sent' || cmd === 'fail') {
    const x = one(arg); if (!x) { console.error('Not found: ' + arg); process.exit(1); }
    const { path, t, ...d } = x;
    await put(path, cmd === 'sent' ? { ...d, status: 'sent', sentAt: Date.now(), err: '' } : { ...d, status: 'failed', err: clean(why, 160) || 'Could not send' });
    console.log(cmd === 'sent' ? 'Marked as sent.' : 'Marked as not sent.');
  } else if (cmd === 'prune') {
    const now = Date.now(); let n = 0;
    for (const x of all) {
      const old = ['sent', 'skipped', 'failed'].includes(x.status) && now - (x.t || 0) > 30 * DAY;
      const late = x.status === 'new' && x.deadline && x.deadline < now - DAY;
      if (old || late) { await q("UPDATE docs SET del=1, t=?2 WHERE path=?1", [x.path, now]); n++; }
    }
    console.log(`Removed ${n}.`);
  }
}
