// Finds open-licence photos of a place on Wikimedia Commons and downloads them, with their credits.
// Only CC0, public domain, CC BY and CC BY-SA photos are kept (all allow reuse with credit, and changes if marked).
// Run: NODE_USE_ENV_PROXY=1 node commons.mjs "<search words>" <how many> <folder>
// Writes <folder>/c1.jpg … and <folder>/credits.json: [{file, title, author, licence, page}]
import fs from 'node:fs';
import path from 'node:path';

const [q, nArg, out] = process.argv.slice(2);
if (!q || !out) { console.error('Usage: node commons.mjs "<search words>" <how many> <folder>'); process.exit(1); }
const N = +nArg || 6, UA = { 'user-agent': 'MagpyeMap/1.0 (https://themagpyemap.co.uk)' };
const OK = /^(CC0|Public domain|CC BY(-SA)? [0-9.]+)/i;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url, asJson) {
  for (let t = 0; t < 6; t++) {
    const r = await fetch(url, { headers: UA });
    if (r.status === 429 || r.status >= 500) { await wait(15000 * (t + 1)); continue; }
    if (!r.ok) throw new Error(r.status + ' ' + url);
    return asJson ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error('Wikimedia kept refusing: ' + url);
}
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&prop=imageinfo&iiprop=url|size|mime|extmetadata&gsrsearch=' + encodeURIComponent(q);
const pages = Object.values((await get(api, true)).query?.pages || {});
const pick = pages.map(p => ({ p, i: p.imageinfo[0] }))
  .filter(({ i }) => i.mime === 'image/jpeg' && Math.max(i.width, i.height) >= 600 && OK.test(strip(i.extmetadata.LicenseShortName?.value)))
  .sort((a, b) => b.i.width * b.i.height - a.i.width * a.i.height).slice(0, N);
fs.mkdirSync(out, { recursive: true });
const credits = [];
for (const [k, { p, i }] of pick.entries()) {
  const file = 'c' + (k + 1) + '.jpg';
  fs.writeFileSync(path.join(out, file), await get(i.url));
  credits.push({ file, title: p.title.replace(/^File:/, '').replace(/\.jpe?g$/i, ''), author: strip(i.extmetadata.Artist?.value) || 'unknown',
    licence: strip(i.extmetadata.LicenseShortName?.value), page: i.descriptionurl });
  await wait(1500);
}
fs.writeFileSync(path.join(out, 'credits.json'), JSON.stringify(credits, null, 1) + '\n');
console.log(credits.map(c => `${c.file}: ${c.author}, ${c.licence}`).join('\n'));
