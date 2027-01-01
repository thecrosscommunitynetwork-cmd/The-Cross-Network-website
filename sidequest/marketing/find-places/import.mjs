// Turns a day's OpenStreetMap download (fetch.mjs) into discoveries waiting for Steve's check, skipping anything
// already on the map (built-in places, local places, archive story pins and earlier discoveries).
//   node import.mjs <raw.json.gz> [--dry]           -> adds 500+ places as disc/<id>, batch = the file's date
//   node import.mjs pics <folder>                    -> uploads <kind>.jpg pictures and saves the kind -> picture list
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node import.mjs ...
// It never approves anything: places stay "pending" until staff approve the day in the admin panel.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { classify, words } from './themes.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const MIN = 500, MAX = 800; // Steve: "500 minimum, more is great"; capped so a day stays checkable
const args = process.argv.slice(2), DRY = args.includes('--dry');
if (!ACCOUNT || !TOKEN || !args[0]) { console.error('Usage: node import.mjs <raw.json.gz> [--dry] | node import.mjs pics <folder>'); process.exit(1); }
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

// ---- pictures: one AI picture per kind of place ----
if (args[0] === 'pics') {
  const dir = args[1], pics = {};
  for (const f of fs.readdirSync(dir).filter(f => /^[a-z-]+\.jpg$/.test(f))) {
    const kind = f.slice(0, -4), id = ('fk' + kind.replace(/-/g, '') + 'xxxxxxxx').slice(0, 20);
    const buf = fs.readFileSync(path.join(dir, f));
    if (buf.length > 1.9e6) throw new Error(f + ' is too big');
    await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'discpic','image/jpeg',unhex(?2),?3) ON CONFLICT(id) DO UPDATE SET data=unhex(?2)", [id, buf.toString('hex'), Date.now()]);
    pics[kind] = id;
  }
  await q("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES('discpic/map','discpic',?1,?2,0,'finder') ON CONFLICT(path) DO UPDATE SET data=?1, t=?2, del=0", [JSON.stringify({ pics }), Date.now()]);
  console.log(JSON.stringify({ pictures: Object.keys(pics).length }));
  process.exit(0);
}

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(args[0])));
const date = raw.date, theme = raw.theme;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('No date in the file');

// nearest town or village, from a coarse grid
const grid = new Map(), cell = (la, lo) => Math.floor(la * 5) + ':' + Math.floor(lo * 5);
for (const t of raw.towns || []) { const k = cell(t[1], t[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
const km = (a, b, c, d) => { const R = 6371, x = (d - b) * Math.PI / 180 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * Math.PI / 180; return R * Math.hypot(x, y); };
function nearest(la, lo) {
  let best = null, bd = 9e9;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of grid.get((Math.floor(la * 5) + i) + ':' + (Math.floor(lo * 5) + j)) || []) { const d = km(la, lo, t[1], t[2]); if (d < bd) { bd = d; best = t; } }
  return bd < 15 ? best[0] : '';
}

// everything already on the map
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|st|saint)\b/g, '').trim();
const have = []; // [normName, lat, lng]
const embed = path.join(HERE, '..', '..', 'site', 'dist', 'embed', 'places.json');
if (fs.existsSync(embed)) for (const p of JSON.parse(fs.readFileSync(embed, 'utf8'))) have.push([norm(p[0]), +p[2], +p[3]]);
for (const r of await q("SELECT json_extract(data,'$.name') n, json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo FROM docs WHERE coll='pois' AND del=0")) have.push([norm(r.n), +r.la, +r.lo]);
for (const r of await q("SELECT json_extract(data,'$.loc.name') n, json_extract(data,'$.loc.lat') la, json_extract(data,'$.loc.lng') lo FROM docs WHERE coll IN ('arcp','arcq') AND del=0")) if (r.la != null) have.push([norm(r.n), +r.la, +r.lo]);
const seenIds = new Set();
for (const r of await q("SELECT path, json_extract(data,'$.n') n, json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo FROM docs WHERE coll='disc'")) { seenIds.add(r.path.slice(5)); have.push([norm(r.n), +r.la, +r.lo]); }
const hgrid = new Map(); const hcell = (la, lo) => Math.floor(la * 20) + ':' + Math.floor(lo * 20);
const addHave = h => { if (!Number.isFinite(h[1]) || !Number.isFinite(h[2])) return; const k = hcell(h[1], h[2]); if (!hgrid.has(k)) hgrid.set(k, []); hgrid.get(k).push(h); };
have.forEach(addHave);
function dupe(n, la, lo) {
  const nn = norm(n);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const h of hgrid.get((Math.floor(la * 20) + i) + ':' + (Math.floor(lo * 20) + j)) || []) {
    const d = km(la, lo, h[1], h[2]);
    if (d < 0.075) return true;                      // a pin already within 75 m
    if (nn && nn.length > 3 && h[0] === nn && d < 2) return true; // same name within 2 km
  }
  return false;
}

// candidates
// UK only: the island of Ireland is kept only inside a rough outline of Northern Ireland (the Republic is left out)
const NI = [[55.33,-6.0],[55.33,-6.4],[55.2,-6.95],[55.17,-7.05],[55.05,-7.25],[54.95,-7.4],[54.85,-7.45],[54.7,-7.55],[54.62,-7.85],[54.55,-8.05],[54.45,-8.17],[54.35,-7.95],[54.2,-7.75],[54.12,-7.55],[54.2,-7.25],[54.12,-7.1],[54.3,-6.85],[54.1,-6.6],[54.03,-6.35],[54.05,-6.05],[54.2,-5.8],[54.4,-5.45],[54.7,-5.55],[55.05,-5.95]];
const inPoly = (la, lo, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ai, oi] = P[i], [aj, oj] = P[j]; if ((oi > lo) !== (oj > lo) && la < (aj - ai) * (lo - oi) / (oj - oi) + ai) c = !c; } return c; };
const IRELAND = (la, lo) => la > 51.3 && la < 55.45 && lo < -5.35 && !(la > 55.25 && lo > -6.1);
// France across the Channel (24 Dec 2026: Normandy and Calais-coast places got in): leave out anything south-east of a line
// that runs just off the English south coast (Selsey, Dungeness, Dover) towards Calais
const CHANNEL = [[-1.0, 49.8], [1.3, 50.75], [1.45, 51.05], [1.9, 51.2]];
const FRANCE = (la, lo) => { if (lo <= CHANNEL[0][0]) return false;
  for (let i = 1; i < CHANNEL.length; i++) { const [x0, y0] = CHANNEL[i - 1], [x1, y1] = CHANNEL[i];
    if (lo <= x1) return la < y0 + (lo - x0) / (x1 - x0) * (y1 - y0); }
  return la < CHANNEL[CHANNEL.length - 1][1]; };
export const UK = (la, lo) => la > 49.8 && la < 60.95 && lo > -8.7 && lo < 1.9 && !FRANCE(la, lo) && (!IRELAND(la, lo) || inPoly(la, lo, NI));
const cands = [];
for (const e of raw.elements || []) {
  const id = 'osm' + e.t + e.id;
  if (seenIds.has(id) || !UK(e.lat, e.lon)) continue;
  const c = classify(e.tags || {});
  if (!c) continue;
  const [cat, kind] = c;
  if (theme !== 'mix' && cat !== theme) continue;
  if (e.tags.name && /^(pillbox|bunker|ruin|ruins|stone|well|cross|tumulus|barrow|cairn)$/i.test(e.tags.name.trim())) e.tags = { ...e.tags, name: '' }; // a bare word is not a real name
  if (e.tags.historic === 'wreck' && /\b(divable|dive|diving|training)\b/i.test(e.tags.name || '')) continue; // dive-training props in quarries (28 Dec 2026), not real wrecks
  if (!e.tags.name && !['pillbox', 'bunker', 'frontline-place'].includes(kind)) continue; // only wartime defences may be named from the nearest town
  const near = nearest(e.lat, e.lon), w = words(e.tags, kind, near);
  if (dupe(w.name, e.lat, e.lon)) continue;
  cands.push({ id, unnamed: !e.tags.name, region: Math.floor(e.lat) + ':' + Math.floor(e.lon), d: { n: w.name, lat: e.lat, lng: e.lon, cat, kind, about: w.about, src: `https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[e.t]}/${e.id}`, osm: e.t + e.id, near, batch: date, st: 'pending', by: 'finder' } });
}
// pick: named places first, spread across the country (one per region in turn), then unnamed ones up to the minimum
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function spread(list, n) {
  const by = new Map(); for (const c of shuffle(list)) { if (!by.has(c.region)) by.set(c.region, []); by.get(c.region).push(c); }
  const out = [], qs = [...by.values()];
  while (out.length < n && qs.some(x => x.length)) for (const x of qs) { if (x.length && out.length < n) out.push(x.pop()); }
  return out;
}
const keep = [];
for (const c of spread(cands.filter(c => !c.unnamed), MAX)) {   // also drop same-name repeats inside today's set
  if (keep.some(k => norm(k.d.n) === norm(c.d.n) && km(k.d.lat, k.d.lng, c.d.lat, c.d.lng) < 2)) continue;
  keep.push(c);
}
if (keep.length < MIN) for (const c of spread(cands.filter(c => c.unnamed), MIN - keep.length)) keep.push(c);
const byCat = keep.reduce((a, c) => (a[c.d.cat] = (a[c.d.cat] || 0) + 1, a), {});
console.log(JSON.stringify({ date, theme, downloaded: (raw.elements || []).length, candidates: cands.length, adding: keep.length, named: keep.filter(c => !c.unnamed).length, byCat, dry: DRY }));
if (DRY) { for (const c of keep.slice(0, 8)) console.log('-', c.d.n, '|', c.d.kind, '|', c.d.about); process.exit(0); }
const now = Date.now();
for (let i = 0; i < keep.length; i += 30) {
  const part = keep.slice(i, i + 30), params = [];
  const vals = part.map((c, k) => { params.push('disc/' + c.id, JSON.stringify({ ...c.d, t: now })); return `(?${2 * k + 1},'disc',?${2 * k + 2},${now},0,'finder')`; }).join(',');
  await q('INSERT OR IGNORE INTO docs(path,coll,data,t,del,by_user) VALUES ' + vals, params);
}
console.log('Added ' + keep.length + ' discoveries for ' + date + ', waiting for review.');
