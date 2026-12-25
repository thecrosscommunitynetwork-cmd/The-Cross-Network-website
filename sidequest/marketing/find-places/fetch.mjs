// Downloads one day's candidate places from OpenStreetMap (free, Overpass API) into a gzipped JSON file.
// It runs here or on GitHub's servers (.github/workflows/find-places.yml) if this session can't reach Overpass.
//   node fetch.mjs <YYYY-MM-DD> <out.json.gz> [theme]   theme defaults to the weekday's (themes.mjs DAY_THEME)
// Output: { date, theme, elements: [{ t:'n'|'w'|'r', id, lat, lon, tags }], towns: [[name, lat, lon]] }
import fs from 'node:fs';
import zlib from 'node:zlib';
import { DAY_THEME, FILTERS, TILES } from './themes.mjs';
const [date, out, themeArg] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !out) { console.error('Usage: node fetch.mjs <YYYY-MM-DD> <out.json.gz> [theme]'); process.exit(1); }
const theme = themeArg || DAY_THEME[new Date(date + 'T12:00:00Z').getUTCDay()];
if (!FILTERS[theme]) { console.error('Unknown theme ' + theme); process.exit(1); }
const EP = (process.env.OVERPASS || 'https://overpass-api.de/api/interpreter').split(',');
const UA = 'MagpyeMap-heritage-finder/1.0 (free community heritage map, themagpyemap.co.uk)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function overpass(q) {
  for (let tries = 0; tries < 4; tries++) {
    const ep = EP[tries % EP.length];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(150e3) });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      if (!txt.trim().startsWith('{')) throw new Error('busy (' + txt.slice(0, 60).replace(/\s+/g, ' ') + ')');
      const j = JSON.parse(txt);
      if (j.remark && /runtime error|timed out|out of memory/i.test(j.remark)) throw new Error(j.remark.slice(0, 80));
      return j.elements || [];
    } catch (e) { console.error('  retry', tries + 1, String(e.message).slice(0, 80)); await sleep(15000 * (tries + 1)); }
  }
  throw new Error('Overpass unreachable');
}
const elements = new Map(), towns = [], missed = [];
for (const [i, b] of TILES.entries()) {
  const bb = b.join(',');
  // one request per area: the places, then (second output) the towns and villages used for "near ..."
  const q = `[out:json][timeout:180];(${FILTERS[theme].map(f => f + `(${bb});`).join('')});out center tags;node["place"~"^(city|town|village)$"]["name"](${bb});out body;`;
  let els;
  try { els = await overpass(q); } catch (e) { missed.push(i + 1); console.error(`tile ${i + 1}/${TILES.length}: skipped (${e.message})`); continue; }
  let np = 0, nt = 0;
  for (const e of els) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null || !e.tags) continue;
    if (e.type === 'node' && /^(city|town|village)$/.test(e.tags.place || '') && e.tags.name) { towns.push([e.tags.name, +lat.toFixed(4), +lon.toFixed(4)]); nt++; continue; }
    elements.set(e.type[0] + e.id, { t: e.type[0], id: e.id, lat: +lat.toFixed(6), lon: +lon.toFixed(6), tags: e.tags }); np++;
  }
  console.error(`tile ${i + 1}/${TILES.length}: ${np} places, ${nt} towns`);
  await sleep(4000);
}
if (missed.length > TILES.length / 2) { console.error('Too many areas failed (' + missed.length + '), nothing saved.'); process.exit(1); }
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ date, theme, fetched: new Date().toISOString(), missed, elements: [...elements.values()], towns })));
console.log(JSON.stringify({ date, theme, places: elements.size, towns: towns.length, missedAreas: missed, out }));
