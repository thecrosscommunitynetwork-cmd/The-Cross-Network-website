// Uploads the read-aloud recordings of the "From the archives" articles into the site's D1 "files" table
// (owner "arcaudio": /api/file only plays them to paying members and staff) and writes each id into articles.json.
// Make the recordings first, one <slug>.mp3 per article, with the free Piper voice "cori" (see WEEKLY.md, AI voices),
// then run:  NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node archive-audio.mjs <folder of mp3s> <ids.json>
// ids.json maps each slug to its file id ("fa" + 14 hex characters of a hash of the text), so a changed article gets a new id.
// Stories approved in the admin panel (arcp/<slug>, or still waiting in arcq/<slug>) aren't in articles.json: give them a
// "path" in ids.json and the id is written straight into that database document instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const DB_NAME = 'magpye-map', CHUNK = 450000, ID_RE = /^fa[0-9a-f]{14}$/;
const [dir, idsFile] = process.argv.slice(2);
if (!ACCOUNT || !TOKEN || !dir || !idsFile) { console.error('Usage: node archive-audio.mjs <folder> <ids.json> (with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN set)'); process.exit(1); }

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
const sizeOf = async id => (await q("SELECT COALESCE(SUM(length(data)),0) AS n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [id]))[0].results[0].n;

const ids = JSON.parse(fs.readFileSync(idsFile, 'utf8'));
const articlesPath = path.join(HERE, '..', 'articles.json');
const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));
for (const { slug, id, path: docPath } of ids) {
  const file = path.join(dir, slug + '.mp3');
  let a = articles.find(x => x.slug === slug);
  if (!a && /^arc[pq]\/[a-z0-9-]{1,80}$/.test(docPath || '')) a = JSON.parse(((await q('SELECT data FROM docs WHERE path=?1', [docPath]))[0].results[0] || {}).data || 'null');
  if (!a || !ID_RE.test(id) || !fs.existsSync(file)) { console.error('Skipped', slug); continue; }
  const buf = fs.readFileSync(file);
  if (await sizeOf(id) !== buf.length) {
    await q("DELETE FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [id]);
    for (let k = 0; k * CHUNK < buf.length; k++) {
      const pid = k ? id + '.' + String(k).padStart(3, '0') : id;
      await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'arcaudio','audio/mpeg',unhex(?2),?3)", [pid, buf.subarray(k * CHUNK, (k + 1) * CHUNK).toString('hex'), Date.now()]);
    }
    const n = await sizeOf(id);
    if (n !== buf.length) throw new Error(`${slug}: stored ${n} bytes, expected ${buf.length}`);
  }
  // an older recording of a changed article is no longer needed
  if (a.audio && a.audio !== id) await q("DELETE FROM files WHERE owner='arcaudio' AND (id=?1 OR (id > ?1 || '.' AND id < ?1 || '/'))", [a.audio]);
  a.audio = id;
  if (!articles.includes(a)) await q("UPDATE docs SET data=json_set(data,'$.audio',?1) WHERE path=?2", [id, docPath]);
  console.log(slug, buf.length);
}
fs.writeFileSync(articlesPath, JSON.stringify(articles, null, 1) + '\n');
