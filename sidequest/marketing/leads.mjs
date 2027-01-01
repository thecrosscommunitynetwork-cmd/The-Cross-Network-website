// People on LinkedIn who may be interested in our work (Steve, 16 Dec 2026). The weekly routine searches with the
// paid GetAnyAPI LinkedIn search (about 3p per 10 people, capped at £2 a week) ONLY while the admin panel's switch
// (lcfg/site on:true) is on, then saves what it found here. Nobody is ever messaged automatically.
//   node leads.mjs status            -> "on" or "off" (and this week's spend so far)
//   node leads.mjs save <file.json>  -> [{name, headline, place, url, topic}] saved as lead/<id>, skipping ones already saved
//   node leads.mjs spend <usd>       -> adds this run's cost to the week's total shown in the panel
//   node leads.mjs prune             -> removes hidden people and anyone found over 90 days ago and never kept
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node leads.mjs status
import fs from 'node:fs';
import crypto from 'node:crypto';

export const WEEK_CAP_USD = 2.4; // about £2
export const TOPICS = [ // query, optional job title, what it's for
  ['local history heritage', '', 'Heritage and local history'],
  ['museum archive heritage officer', '', 'Heritage organisations'],
  ['small business owner', 'Owner', 'Websites for small businesses'],
  ['community interest company director', '', 'CICs and charities'],
  ['school business manager', '', 'Schools'],
  ['marketing manager', '', 'Drone, media and branding'],
];
export const PLACE = 'Wigan, Greater Manchester';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function tidy(list) {
  const seen = new Set(), out = [];
  for (const l of Array.isArray(list) ? list : []) {
    const url = clean(l.url, 300).split('?')[0];
    if (!/^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_%-]{2,100}\/?$/.test(url) || seen.has(url)) continue;
    seen.add(url);
    out.push({ name: clean(l.name, 80), headline: clean(l.headline, 160), place: clean(l.place, 80), url, topic: clean(l.topic, 60) });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, arg] = process.argv.slice(2);
  if (!ACCOUNT || !TOKEN || !['status', 'save', 'spend', 'prune'].includes(cmd)) { console.error('Usage: node leads.mjs status | save <file> | spend <usd> | prune'); process.exit(1); }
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
  const put = (path, coll, d) => q("INSERT INTO docs (path, coll, data, t, del, by_user) VALUES (?1, ?2, ?3, ?4, 0, 'leads') ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0", [path, coll, JSON.stringify(d), Date.now()]);
  const cfg = JSON.parse(((await q("SELECT data FROM docs WHERE path='lcfg/site' AND del=0"))[0] || {}).data || '{}');
  const wk = (() => { const d = new Date(); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); })();
  const spent = cfg.week === wk ? +cfg.spent || 0 : 0;
  if (cmd === 'status') console.log(cfg.on === true ? `on (spent $${spent.toFixed(2)} of $${WEEK_CAP_USD} this week)` : 'off');
  else if (cmd === 'spend') { await put('lcfg/site', 'lcfg', { ...cfg, week: wk, spent: +(spent + Math.max(0, +arg || 0)).toFixed(4) }); console.log('Week spend now $' + (spent + (+arg || 0)).toFixed(2)); }
  else if (cmd === 'save') {
    if (cfg.on !== true) { console.log('Switched off in the admin panel: nothing saved.'); process.exit(0); }
    const list = tidy(JSON.parse(fs.readFileSync(arg, 'utf8')));
    let n = 0;
    for (const l of list) {
      const id = 'li-' + crypto.createHash('sha256').update(l.url).digest('hex').slice(0, 16);
      if ((await q("SELECT 1 FROM docs WHERE path=?1", ['lead/' + id])).length) continue;
      await put('lead/' + id, 'lead', { ...l, status: 'new', found: Date.now() }); n++;
    }
    console.log('Saved', n, 'new people (' + (list.length - n) + ' already listed).');
  } else {
    const old = Date.now() - 90 * 864e5;
    const rows = await q("SELECT path FROM docs WHERE coll='lead' AND del=0 AND (json_extract(data,'$.status')='hidden' OR (json_extract(data,'$.status')!='kept' AND json_extract(data,'$.found') < ?1))", [old]);
    for (const r of rows) await q("UPDATE docs SET del=1, t=?2 WHERE path=?1", [r.path, Date.now()]);
    console.log('Removed', rows.length);
  }
}
