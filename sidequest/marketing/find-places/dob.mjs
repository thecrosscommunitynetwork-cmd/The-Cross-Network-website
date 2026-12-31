// WW1 & WW2 defences layer (Steve, 30 Dec 2026): turns the Defence of Britain Archive's Google Earth file into
// discoveries (cat 'dob') waiting for Steve's check, one batch per area so he can approve an area at a time.
//
// Source and licence: Council for British Archaeology (2006) Defence of Britain Archive [data-set]. York:
// Archaeology Data Service [distributor] https://doi.org/10.5284/1000327, under the ADS Terms of Use and Access:
// reused for learning, credited on every pin, our own wording is public domain, the layer is free for everyone
// and never sold. eDoB Online (edobmap.com) is linked for photos, never copied.
//
//   unzip -p DoB_Google_Earth.kmz doc.kml > doc.kml
//   node dob.mjs <doc.kml> <towns.json.gz> [--dry]
// towns.json.gz: any raw/<date>.json.gz from the daily finder (its "towns" list names each site after the nearest town).
// Run with: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
// It never approves anything: every place stays "pending" until staff approve its area in the admin panel.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const args = process.argv.slice(2), DRY = args.includes('--dry'), [KML, TOWNS] = args.filter(a => !a.startsWith('--'));
if (!ACCOUNT || !TOKEN || !KML || !TOWNS) { console.error('Usage: node dob.mjs <doc.kml> <towns.json.gz> [--dry]'); process.exit(1); }
const DATE = new Date().toISOString().slice(0, 10);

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

// ---- read the archive's records ----
const unesc = s => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const kml = fs.readFileSync(KML, 'utf8'), recs = new Map();
for (const pm of kml.match(/<Placemark>[\s\S]*?<\/Placemark>/g) || []) {
  const name = (pm.match(/<name>([^<]*)<\/name>/) || [])[1] || '';
  const m = name.match(/^(.*?):\s*S(\d+)\s*$/), c = pm.match(/<coordinates>\s*([-\d.]+),([-\d.]+)/);
  if (!m || !c) continue;
  const d = (pm.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) || [])[1] || '';
  const field = lab => unesc((d.match(new RegExp('<b>' + lab + ':\\s*</b>([\\s\\S]*?)(?:<br\\s*/?>|</td>)')) || [])[1]);
  const ref = +m[2];
  if (!recs.has(ref)) recs.set(ref, { ref, type: m[1].trim(), loc: field('Location'), cond: field('Condition'), desc: field('Description'), lat: +c[2], lng: +c[1] });
}

// ---- words, in our own wording ----
const TIDY = [[/\bANTI\s+TANK\b/gi, 'anti-tank'], [/\bANTI\s+LANDING\b/gi, 'anti-landing'], [/\bANTI\s+AIRCRAFT\b/gi, 'anti-aircraft'], [/\bANTI\s+INVASION\b/gi, 'anti-invasion'],
  [/\bANTI\s+PERSONNEL\b/gi, 'anti-personnel'], [/\bhome guard\b/gi, 'Home Guard'], [/\bvickers\b/gi, 'Vickers'], [/\ballan williams\b/gi, 'Allan Williams'], [/\bpickett hamilton\b/gi, 'Pickett-Hamilton'],
  [/\broc\b/gi, 'ROC'], [/\braf\b/gi, 'RAF'], [/\bww(i|1)\b/gi, 'WW1'], [/\bww(ii|2)\b/gi, 'WW2']];
function friendly(type) {
  let t = type.replace(/\s*\((?:\d+\/\d+|[\d/]+)\)\s*/g, ' ');            // drop record codes like (11008/41)
  const fw = t.match(/^PILLBOX\s*\(TYPE\s*FW3\/(\w+)\)/i);
  if (fw) return 'Type ' + fw[1].toUpperCase() + ' pillbox';
  const pb = t.match(/^PILLBOX\s*\(([^)]+)\)/i);
  if (pb) t = /variant|unknown|other/i.test(pb[1]) ? 'pillbox' : pb[1].toLowerCase() + ' pillbox';
  t = t.toLowerCase().replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  t = { cube: 'anti-tank cube', cylinder: 'anti-tank cylinder', pimple: 'anti-tank pimple', 'nodal point': 'nodal point (a defended town or village)' }[t] || t;
  for (const [a, b] of TIDY) t = t.replace(a, b);
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function kindOf(type) {
  const t = type.toUpperCase();
  if (/PILLBOX|ALLAN WILLIAMS|PICKETT HAMILTON|TURRET/.test(t)) return 'pillbox';
  if (/AUXILIARY UNIT|BUNKER|COMMAND POST|DEEP SHELTER|HEADQUARTERS|OPERATIONAL BASE|SHELTER/.test(t)) return 'bunker';
  if (/BATTERY|GUN EMPLACEMENT|GUN POSITION|SPIGOT MORTAR|ANTI AIRCRAFT|MACHINE GUN|SEARCHLIGHT/.test(t)) return 'battery';
  if (/^AIRFIELD|AIRSTRIP|DUMMY AIRFIELD/.test(t)) return 'airfield';
  if (/ANTI TANK|CUBE|CYLINDER|PIMPLE|ROADBLOCK|ROAD BLOCK|DRAGON|TANK TRAP|BEACH SCAFFOLDING|RAIL BLOCK/.test(t)) return 'anti-tank';
  if (/\bFORT\b|REDOUBT|STRONGPOINT|CASEMATE/.test(t)) return 'fort';
  return 'frontline-place';
}
// clearly Second World War anti-invasion types; anything else is only called a 20th-century defence (facts only)
const WW2 = /PILLBOX|SPIGOT MORTAR|HOME GUARD|AUXILIARY UNIT|ALLAN WILLIAMS|PICKETT HAMILTON|FLAME|FOUGASSE|PETROLEUM WARFARE|NODAL POINT|ANTI TANK|CUBE|CYLINDER|PIMPLE|BEACH SCAFFOLDING|ANTI LANDING|DEFENDED LOCALITY|ANTI INVASION/i;
const AN = s => (/^[aeiou]/i.test(s) && !/^(one|use|uni)/i.test(s) ? 'an ' : 'a ') + s;
function about(r, thing) {
  const what = WW2.test(r.type) ? ', part of Britain\u2019s Second World War defences against invasion' : ', a 20th-century military defence';
  const c = r.cond.toLowerCase(), lo = thing.charAt(0).toLowerCase() + thing.slice(1);
  let s;
  if (c === 'removed') s = 'There was once ' + AN(lo) + ' here' + what + '. It has since been removed, so there may be nothing left to see.';
  else if (c === 'infilled') s = 'There was once ' + AN(lo) + ' here' + what + '. It has since been filled in.';
  else {
    s = thing.charAt(0).toUpperCase() + thing.slice(1) + what + '.';
    s += { good: ' When it was recorded it was in good condition.', fair: ' When it was recorded it was in fair condition.', bad: ' When it was recorded it was in poor condition.', 'very bad': ' When it was recorded it was in very poor condition.',
      'extant but condition unknown': ' It was recorded as still standing, but its condition wasn\u2019t noted.' }[c] || ' Its condition wasn\u2019t recorded.';
  }
  if (r.loc && !/private data/i.test(r.loc)) s += ' Recorded as (the archive\u2019s own words): \u201c' + r.loc.replace(/\.$/, '').slice(0, 220) + '\u201d.';
  return s + ' Recorded by the Defence of Britain Project (1995 to 2001), so things may have changed since.';
}
// never map private homes: buildings people live in, and anything in a garden or at a house
const HOMELY_TYPES = /FORTIFIED HOUSE|DEFENDED BUILDING|LOOPHOLED WALL|DEFENDED HOUSE/i;
const HOMELY_WORDS = /\b(gardens?|cottages?|bungalows?|farm ?houses?|houses?|residences?|residential|dwellings?|homes?|private|occupied)\b/i;
const homely = r => HOMELY_TYPES.test(r.type) || /^\s*\d+[a-z]?\s*,/i.test(r.loc) || HOMELY_WORDS.test((r.loc + ' ' + r.desc).replace(/\bhome guard\b/gi, ''));

// ---- areas (one batch each, roughly), and the nearest town ----
const scotBorder = lng => lng < -3.05 ? 54.95 : lng > -2.03 ? 55.78 : 54.98 + (lng + 3.05) * 0.784;
function area(la, lo) {
  if (lo < -5.35 && la > 54 && la < 55.45) return 'ni';
  if (la > scotBorder(lo)) return 's';
  const walesW = la > 52.7 ? -3.05 : la > 52.0 ? -3.0 : -2.7;
  if (la > 51.35 && la < 53.45 && lo < walesW && lo > -5.4) return 'cy';
  if (la > 51.38 && la < 51.62 && lo > -0.42 && lo < 0.12) return 'ln';
  if (la > 52.95 && la < 54.25 && lo > -3.25 && lo < -1.95 && !(la > 53.95 && lo > -2.3)) return 'nw';
  if (la >= 53.3) return 'n';
  if (la > 51.95 && la < 53.15 && lo > -3.15 && lo < -1.2) return 'w';
  if (lo > -0.75) return 'e';
  return 'sw';
}
const km = (a, b, c, d) => { const R = 6371, x = (d - b) * Math.PI / 180 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * Math.PI / 180; return R * Math.hypot(x, y); };
const grid = new Map();
for (const t of JSON.parse(zlib.gunzipSync(fs.readFileSync(TOWNS))).towns || []) { const k = Math.floor(t[1] * 5) + ':' + Math.floor(t[2] * 5); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
function nearest(la, lo) {
  let best = null, bd = 9e9;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of grid.get((Math.floor(la * 5) + i) + ':' + (Math.floor(lo * 5) + j)) || []) { const d = km(la, lo, t[1], t[2]); if (d < bd) { bd = d; best = t; } }
  return bd < 15 ? best[0] : '';
}

// ---- everything already on the map (the same checks as the daily finder) ----
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const have = [];
const embed = path.join(HERE, '..', '..', 'site', 'dist', 'embed', 'places.json');
if (fs.existsSync(embed)) for (const p of JSON.parse(fs.readFileSync(embed, 'utf8'))) have.push([+p[2], +p[3]]);
for (const r of await q("SELECT json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo FROM docs WHERE coll='pois' AND del=0")) have.push([+r.la, +r.lo]);
for (const r of await q("SELECT json_extract(data,'$.loc.lat') la, json_extract(data,'$.loc.lng') lo FROM docs WHERE coll IN ('arcp','arcq') AND del=0")) if (r.la != null) have.push([+r.la, +r.lo]);
const seen = new Set();
for (const r of await q("SELECT path, json_extract(data,'$.lat') la, json_extract(data,'$.lng') lo FROM docs WHERE coll='disc'")) { seen.add(r.path.slice(5)); have.push([+r.la, +r.lo]); }
const hgrid = new Map(), hk = (la, lo) => Math.floor(la * 20) + ':' + Math.floor(lo * 20);
const addHave = (la, lo) => { if (!Number.isFinite(la) || !Number.isFinite(lo)) return; const k = hk(la, lo); if (!hgrid.has(k)) hgrid.set(k, []); hgrid.get(k).push([la, lo]); };
for (const h of have) addHave(h[0], h[1]);
const near = (la, lo, m) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of hgrid.get((Math.floor(la * 20) + i) + ':' + (Math.floor(lo * 20) + j)) || []) if (km(la, lo, h[0], h[1]) < m / 1000) return true; return false; };

// ---- pick ----
const out = [], skip = { homes: 0, nearby: 0, done: 0, outside: 0 };
for (const r of [...recs.values()].sort((a, b) => a.ref - b.ref)) {
  const id = 'dob' + r.ref;
  if (seen.has(id)) { skip.done++; continue; }
  if (!(r.lat > 49.8 && r.lat < 61 && r.lng > -8.7 && r.lng < 2)) { skip.outside++; continue; }
  if (homely(r)) { skip.homes++; continue; }
  if (near(r.lat, r.lng, 75)) { skip.nearby++; continue; }   // a pin already within 75 m (OpenStreetMap pillboxes and the rest)
  const thing = friendly(r.type), town = nearest(r.lat, r.lng), a = area(r.lat, r.lng);
  const sref = 'S' + String(r.ref).padStart(7, '0');
  out.push({ id, a, d: { n: (thing + (town ? ', ' + town : '')).slice(0, 100), lat: +r.lat.toFixed(6), lng: +r.lng.toFixed(6), cat: 'dob', kind: kindOf(r.type), about: about(r, thing), src: 'https://archaeologydataservice.ac.uk/archives/view/dob/ai_full_r.cfm?refno=' + r.ref, dob: sref, gone: /^(removed|infilled)$/i.test(r.cond), near: town, batch: 'dob' + a + '-' + DATE, st: 'pending', by: 'finder' } });
  addHave(r.lat, r.lng);
}
const byArea = out.reduce((m, c) => (m[c.a] = (m[c.a] || 0) + 1, m), {}), byKind = out.reduce((m, c) => (m[c.d.kind] = (m[c.d.kind] || 0) + 1, m), {});
console.log(JSON.stringify({ records: recs.size, adding: out.length, removedOrInfilled: out.filter(c => c.d.gone).length, skip, byArea, byKind, dry: DRY }));
if (DRY) { for (const c of [...out].sort(() => Math.random() - .5).slice(0, 12)) console.log('-', c.a, '|', c.d.n, '|', c.d.kind, '|', c.d.about); process.exit(0); }
const now = Date.now();
for (let i = 0; i < out.length; i += 30) {
  const part = out.slice(i, i + 30), params = [];
  const vals = part.map((c, k) => { params.push('disc/' + c.id, JSON.stringify({ ...c.d, t: now })); return `(?${2 * k + 1},'disc',?${2 * k + 2},${now},0,'finder')`; }).join(',');
  await q('INSERT OR IGNORE INTO docs(path,coll,data,t,del,by_user) VALUES ' + vals, params);
  if (i % 1500 === 0) console.error('saved ' + (i + part.length) + ' of ' + out.length);
}
console.log('Added ' + out.length + ' WW1 & WW2 defences, waiting for review in ' + Object.keys(byArea).length + ' area batches.');
