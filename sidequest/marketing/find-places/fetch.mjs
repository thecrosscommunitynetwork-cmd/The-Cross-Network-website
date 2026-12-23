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
  for (let tries = 0; tries < 6; tries++) {
    const ep = EP[tries % EP.length];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(150e3) });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      return j.elements || [];
    } catch (e) { console.error('  retry', tries + 1, String(e.message).slice(0, 80)); await sleep(8000 * (tries + 1)); }
  }
  throw new Error('Overpass unreachable');
}
const elements = new Map(), towns = [];
for (const [i, b] of TILES.entries()) {
  const bb = b.join(',');
  const q = `[out:json][timeout:120];(${FILTERS[theme].map(f => f + `(${bb});`).join('')});out center tags;`;
  const els = await overpass(q);
  for (const e of els) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null || !e.tags) continue;
    elements.set(e.type[0] + e.id, { t: e.type[0], id: e.id, lat: +lat.toFixed(6), lon: +lon.toFixed(6), tags: e.tags });
  }
  const tw = await overpass(`[out:json][timeout:60];node["place"~"^(city|town|village)$"]["name"](${bb});out tags;`.replace('out tags', 'out body'));
  for (const e of tw) if (e.tags?.name) towns.push([e.tags.name, +e.lat.toFixed(4), +e.lon.toFixed(4)]);
  console.error(`tile ${i + 1}/${TILES.length}: ${els.length} places, ${tw.length} towns`);
  await sleep(1500);
}
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ date, theme, fetched: new Date().toISOString(), elements: [...elements.values()], towns })));
console.log(JSON.stringify({ date, theme, places: elements.size, towns: towns.length, out }));
