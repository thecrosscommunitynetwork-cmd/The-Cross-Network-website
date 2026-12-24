// OMG Exploring stock check (Steve, 23 Dec 2026: keep about 12 spare videos ready so nothing depends on him working daily;
// 3 post a day, 4 when he says so). Reads config.json, counts the OMG videos still to come on the site (made, not yet posted),
// and says how many to make now. With --places it also lists unused places that have checked history or folklore on the map,
// with their page and address, so the next batch can be written from them. It never posts, approves or changes anything.
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node stock.mjs [--places]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), SQ = path.join(HERE, '..', '..');
const cfg = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json'), 'utf8'));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300)); return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
  }
};
const db = (await api('')).find(d => d.name === 'magpye-map');
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;

// OMG videos still to come: made by omg-daily, not posted anywhere yet and not paused or flagged away
// Approving a post in the admin panel re-stamps by_user with Steve's account, so also count posts by their OMG batch label.
const rows = await q(`SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND (by_user='omg-daily' OR data LIKE '%"week":"OMG-%')`);
const posts = rows.map(r => ({ p: r.path, s: JSON.parse(r.data) })).filter(({ s }) => String(s.week || '').startsWith('OMG-') || !s.week);
const posted = s => Object.values(s.res || {}).some(r => r && (r.st === 'done' || r.st === 'wait'));
const ahead = posts.filter(({ s }) => !posted(s) && !s.vidGone);
const approved = ahead.filter(({ s }) => s.ok).length;
const need = Math.max(0, cfg.stock - ahead.length);
console.log(`Stock: ${ahead.length} OMG videos still to come (${approved} approved, ${ahead.length - approved} waiting for Steve). Target ${cfg.stock}, ${cfg.perDay} a day. Make now: ${need}.`);
if (ahead.length && approved === 0) console.log('Note: none of the stock is approved yet, so nothing will post until Steve approves it.');

if (process.argv.includes('--places')) {
  // pages already used in any video
  const used = new Set();
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name === 'stories.json') for (const m of fs.readFileSync(p, 'utf8').matchAll(/"page":\s*"([a-z0-9-]+)"/g)) used.add(m[1]); } };
  walk(path.join(SQ, 'marketing'));
  const LORE = JSON.parse(fs.readFileSync(path.join(SQ, 'lore.json'), 'utf8')), map = fs.readFileSync(path.join(SQ, 'map.html'), 'utf8');
  const slug = n => String(n).toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const out = [];
  for (const [id, l] of Object.entries(LORE)) {
    const e = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = map.match(new RegExp(`[{,]\\s*"?id"?\\s*:\\s*"${e}"[^}]*`));
    if (!m) continue;
    const name = (m[0].match(/"?name"?\s*:\s*"([^"]+)"/) || [])[1], addr = (m[0].match(/"?addr"?\s*:\s*"([^"]+)"/) || [])[1] || '';
    if (!name) continue;
    const page = slug(name);
    if (used.has(page) || !fs.existsSync(path.join(SQ, 'site', 'dist', 'places', page))) continue;
    const f = (l.f || []).join(' '), h = (l.h || []).join(' ');
    if (!f && h.length < 200) continue; // too little checked text for a 35-second video
    out.push({ id, page, name, addr, folklore: !!f, words: (f + ' ' + h).split(/\s+/).length });
  }
  out.sort((a, b) => b.folklore - a.folklore || b.words - a.words);
  console.log(`${out.length} unused places with enough checked text (folklore first):`);
  for (const o of out.slice(0, 60)) console.log(`${o.folklore ? 'F' : 'H'} ${o.id} | ${o.page} | ${o.name} | ${o.addr}`);
}
