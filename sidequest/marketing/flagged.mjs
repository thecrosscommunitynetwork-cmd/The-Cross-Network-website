// Posts staff flagged "🚩 Needs re-doing" in the admin panel's Social posts box.
//   node flagged.mjs list          -> JSON list of flagged posts (id, brand, kind, title, when, note, pics, video/cover/images)
//   pics: real pictures Steve picked or uploaded on the card ({src, label, credit}); put them into the re-made post.
//   node flagged.mjs done <id> [json file with new fields, e.g. {"video":…,"cover":…,"ig":…,"fb":…}]
//                                  -> saves the re-made version and puts it back in the box for staff to check again
// It never posts anything and never approves anything.
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node flagged.mjs list
import fs from 'node:fs';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const [cmd, id, file] = process.argv.slice(2);
if (!ACCOUNT || !TOKEN || !['list', 'done'].includes(cmd) || (cmd === 'done' && !/^[\w-]{3,80}$/.test(id || ''))) {
  console.error('Usage: node flagged.mjs list | node flagged.mjs done <post id> [fields.json]'); process.exit(1);
}
const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
  }
};
const db = (await api('')).find(d => d.name === DB_NAME);
if (!db) { console.error('Database not found:', DB_NAME); process.exit(1); }
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;

if (cmd === 'list') {
  const rows = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND json_extract(data,'$.flag') IS NOT NULL AND json_extract(data,'$.flag.at') IS NOT NULL");
  console.log(JSON.stringify(rows.map(r => { const d = JSON.parse(r.data); return { id: r.path.slice(6), brand: d.brand || 'magpye', kind: d.kind, title: d.title, when: new Date(d.when).toISOString(), note: d.flag.note || '', pics: d.flag.pics || [], video: d.video, cover: d.cover, images: d.images }; }), null, 1));
} else {
  const row = (await q("SELECT data FROM docs WHERE path=?1 AND del=0", ['spost/' + id]))[0];
  if (!row) { console.error('No such post:', id); process.exit(1); }
  const d = JSON.parse(row.data), ch = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const KEEP = ['video', 'cover', 'images', 'ig', 'fb', 'title', 'yt'];
  for (const k of Object.keys(ch)) if (!KEEP.includes(k)) { console.error('Field not allowed:', k); process.exit(1); }
  const out = { ...d, ...ch, ok: false, flag: null, redoneAt: Date.now(), redoNote: d.flag && d.flag.note || '' };
  await q("UPDATE docs SET data=?2, t=?3 WHERE path=?1", ['spost/' + id, JSON.stringify(out), Date.now()]);
  console.log('Put back for checking:', id);
}
