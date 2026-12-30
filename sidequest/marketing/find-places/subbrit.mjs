// Underground places layer (Steve, 30 Dec 2026): Subterranea Britannica's "places to visit" list, written up in
// our own words (subbrit-words.json, 2-3 lines each from the facts), as discoveries (cat 'under') waiting for
// Steve's check. Every pin credits Subterranea Britannica and links to its page. Their own text is never copied.
//
//   node subbrit.mjs [--dry]
// Run with: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
// Two batches, so Steve can approve them separately: sbuk-<date> (UK, Ireland and the Channel Islands)
// and sbabroad-<date> (the rest of Europe and Gibraltar). Nothing is approved here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const DRY = process.argv.includes('--dry');
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.'); process.exit(1); }
const DATE = new Date().toISOString().slice(0, 10);
const NEAR_M = 150;   // an existing pin this close is the same place

const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 2000 * (tries + 1))); }
  }
};
const dbId = (await api('')).find(d => d.name === DB_NAME).uuid;
const q = async (sql, params = []) => (await api('/' + dbId + '/query', { sql, params }))[0].results;

const words = JSON.parse(fs.readFileSync(path.join(HERE, 'subbrit-words.json'), 'utf8'));
const ID = /^[a-z0-9]{3,40}$/, SLUG = /^[a-z0-9-]{1,120}$/;
for (const w of words) {
  if (!ID.test(w.id) || !SLUG.test(w.slug) || !Number.isFinite(w.lat) || !Number.isFinite(w.lng) || !w.about || !w.kind) throw new Error('Bad entry: ' + JSON.stringify(w).slice(0, 200));
}

// ---- what is on the map already ----
const km = (a, b, c, d) => { const R = 6371, x = (d - b) * Math.PI / 180 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * Math.PI / 180; return R * Math.hypot(x, y); };
const have = [];
const embed = path.join(HERE, '..', '..', 'site', 'dist', 'embed', 'places.json');
if (fs.existsSync(embed)) for (const p of JSON.parse(fs.readFileSync(embed, 'utf8'))) have.push([+p[2], +p[3], String(p[1] || '')]);
for (const r of await q("SELECT json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo, json_extract(data,'$.n') n FROM docs WHERE coll='pois' AND del=0")) have.push([+r.la, +r.lo, String(r.n || '')]);
for (const r of await q("SELECT json_extract(data,'$.loc.lat') la, json_extract(data,'$.loc.lng') lo, json_extract(data,'$.t') n FROM docs WHERE coll IN ('arcp','arcq') AND del=0")) if (r.la != null) have.push([+r.la, +r.lo, String(r.n || '')]);
const seen = new Set();
for (const r of await q("SELECT path, json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo, json_extract(data,'$.n') n FROM docs WHERE coll='disc'")) { seen.add(r.path.slice(5)); if (!r.path.startsWith('disc/sb')) have.push([+r.la, +r.lo, String(r.n || '')]); }
// The same place: very close (15 m), or close (150 m) and sharing a telling word in the name, or both a Cold War bunker.
const COMMON = new Set('the and of at in on for with near old new house park hall station museum castle tunnel tunnels mine mines cave caves cavern fort post centre center control emergency war rooms room radar road street church cathedral site area great little north south east west upper lower deep shelter shelters'.split(' '));
const words2 = s => new Set(String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length >= 4 && !COMMON.has(w)));
const BUNKERISH = /bunker|\broc\b|observer corps|nuclear|cold war|rotor|rghq|rsg/i;
const same = (w, h, m) => m < 15 || (m < NEAR_M && ([...words2(w.n)].some(x => words2(h[2].replace(/-/g, ' ')).has(x)) || (BUNKERISH.test(w.n + ' ' + w.kind) && BUNKERISH.test(h[2]))));
const nearOne = w => have.find(h => Number.isFinite(h[0]) && same(w, h, km(w.lat, w.lng, h[0], h[1]) * 1000));

// ---- pick ----
const out = [], skip = { done: 0, nearby: [] };
for (const w of words) {
  if (seen.has(w.id)) { skip.done++; continue; }
  const dup = nearOne(w);
  if (dup) { skip.nearby.push(w.n + ' (near ' + dup[2].slice(0, 40) + ')'); continue; }
  const batch = (w.abroad ? 'sbabroad-' : 'sbuk-') + DATE;
  out.push({ id: w.id, d: { n: w.n.slice(0, 100), lat: w.lat, lng: w.lng, cat: 'under', kind: w.kind, about: w.about, src: 'https://www.subbrit.org.uk/sites/' + w.slug + '/', near: w.where, abroad: !!w.abroad, batch, st: 'pending', by: 'finder' } });
}
const byBatch = out.reduce((m, c) => (m[c.d.batch] = (m[c.d.batch] || 0) + 1, m), {});
console.log(JSON.stringify({ places: words.length, adding: out.length, byBatch, already: skip.done, nearby: skip.nearby.length, dry: DRY }));
for (const s of skip.nearby) console.log('  skipped, already on the map:', s);
if (DRY) process.exit(0);
const now = Date.now();
for (let i = 0; i < out.length; i += 30) {
  const part = out.slice(i, i + 30), params = [];
  const vals = part.map((c, k) => { params.push('disc/' + c.id, JSON.stringify({ ...c.d, t: now })); return `(?${2 * k + 1},'disc',?${2 * k + 2},${now},0,'finder')`; }).join(',');
  await q('INSERT OR IGNORE INTO docs(path,coll,data,t,del,by_user) VALUES ' + vals, params);
}
console.log('Added ' + out.length + ' underground places, waiting for review.');
