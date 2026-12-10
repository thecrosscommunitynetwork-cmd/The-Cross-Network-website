// Lists members' approved ("live") photos that may be used in the weekly social posts: only photos whose sender
// ticked "The Cross Community Network CIC may ... use it in its social media and marketing, credited to my first name".
// Under-16s' photos are left out. Prints JSON: [{ k, place, title, img, more, credit, t }].
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node member-photos.mjs > member-photos.json
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
if (!ACCOUNT || !TOKEN) { console.error('Usage: CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… node member-photos.mjs'); process.exit(1); }
const api = async (p, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.result;
};
const db = (await api('')).find(d => d.name === DB_NAME);
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;

// the consent lives on the member's own submission (inbox/<uid>.subs[]); the live photo is posts/<same k>
const ok = new Map();
for (const row of await q("SELECT data FROM docs WHERE coll='inbox' AND del=0")) {
  for (const s of (JSON.parse(row.data || '{}').subs || [])) {
    if (s && s.k && s.marketing === true && s.age !== 'u16') ok.set(s.k, String(s.name || '').trim().split(/\s+/)[0] || '');
  }
}
const out = [];
for (const row of await q("SELECT path, data FROM docs WHERE coll='posts' AND del=0")) {
  const k = row.path.slice(6), p = JSON.parse(row.data || '{}');
  if (!ok.has(k) || !p.img) continue;
  out.push({ k, place: p.place || '', title: p.title || '', img: p.img, more: p.more || [], credit: ok.get(k), t: p.t || 0 });
}
out.sort((a, b) => b.t - a.t);
console.log(JSON.stringify(out, null, 1));
console.error(out.length + ' live photos may be used (marketing permission given).');
