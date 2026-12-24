// Puts the week's images and Reels into the site's D1 "files" table, so Facebook and Instagram can fetch them from
// https://themagpyemap.co.uk/api/file/<id> (the same address member photos use). Writes media.json.
// D1 limits the size of one value, so large files are stored as numbered pieces (<id>.001 …) that /api/file joins.
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node upload.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN } = {};
const DB_NAME = 'magpye-map', SITE = 'https://themagpyemap.co.uk', CHUNK = 450000;
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }
const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
  }
};
const db = (await api('')).find(d => d.name === DB_NAME);
if (!db) { console.error('Database not found:', DB_NAME); process.exit(1); }
const q = (sql, params = []) => api('/' + db.uuid + '/query', { sql, params });

const list = [];
for (const f of fs.readdirSync(path.join(HERE, 'img')).sort()) {
  const m = f.match(/^(p\d\d)-(\d+|cover)\.jpg$/); if (!m) continue;
  list.push({ key: f.replace('.jpg', ''), id: 'fw1213' + m[1] + (m[2] === 'cover' ? 'cover' : 'img' + m[2]), file: path.join(HERE, 'img', f), type: 'image/jpeg' });
}
for (const f of fs.readdirSync(path.join(HERE, 'reels')).sort()) {
  const m = f.match(/^(p\d\d)\.mp4$/); if (!m) continue;
  list.push({ key: m[1] + '-reel', id: 'fw1213' + m[1] + 'reel', file: path.join(HERE, 'reels', f), type: 'video/mp4' });
}
const media = {};
for (const it of list) {
  const buf = fs.readFileSync(it.file);
  const pieces = Math.ceil(buf.length / CHUNK);
  const got = (await q("SELECT COALESCE(SUM(length(data)),0) AS n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [it.id]))[0].results[0].n;
  if (got !== buf.length) {
    await q("DELETE FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [it.id]);
    for (let k = 0; k < pieces; k++) {
      const pid = k ? it.id + '.' + String(k).padStart(3, '0') : it.id;
      await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,unhex(?3),?4)", [pid, it.type, buf.subarray(k * CHUNK, (k + 1) * CHUNK).toString('hex'), Date.now()]);
    }
    const n = (await q("SELECT SUM(length(data)) AS n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [it.id]))[0].results[0].n;
    if (n !== buf.length) throw new Error(`${it.id}: stored ${n} bytes, expected ${buf.length}`);
  }
  media[it.key] = SITE + '/api/file/' + it.id;
  process.stdout.write(`${it.key} ${buf.length}\n`);
}
fs.writeFileSync(path.join(HERE, 'media.json'), JSON.stringify(media, null, 1) + '\n');
console.log('Uploaded', list.length, 'files');
