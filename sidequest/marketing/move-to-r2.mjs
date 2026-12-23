// Moves stored files (videos, pictures, audio) out of the site's database into the private R2 bucket "magpye-media"
// (Steve switched R2 on, 23 Dec 2026), so the database stays small. Each file keeps its row in the database (owner and
// type, so every privacy rule still works) with empty contents; the site then reads the bytes from R2 (server/web-api.js).
// A file is only emptied in the database after R2 has it, the same size.
//   node move-to-r2.mjs list            what would move
//   node move-to-r2.mjs run [--max 50]  move up to that many files (oldest first)
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID (the hourly job sets them); NODE_USE_ENV_PROXY=1 in this sandbox.
const A = process.env.CLOUDFLARE_ACCOUNT_ID, H = { authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN };
const DB = 'd9de93fa-d018-437d-8949-5ab770687873', BUCKET = 'magpye-media';
const API = 'https://api.cloudflare.com/client/v4/accounts/' + A;
const [cmd = 'list', ...rest] = process.argv.slice(2);
const max = +(rest[rest.indexOf('--max') + 1] || 0) || 50;

async function q(sql, params = []) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(API + '/d1/database/' + DB + '/query', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ sql, params }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.success) return j.result[0].results;
    if (k === 3) throw new Error('Database: ' + JSON.stringify(j.errors || r.status).slice(0, 200));
    await new Promise(ok => setTimeout(ok, 2000 * (k + 1)));
  }
}

async function moveOne(f) {
  const parts = [f.id, ...(await q("SELECT id FROM files WHERE id > ?1 || '.' AND id < ?1 || '/' ORDER BY id", [f.id])).map(r => r.id)];
  const bufs = [];
  for (const id of parts) bufs.push(Buffer.from((await q('SELECT hex(data) h FROM files WHERE id=?1', [id]))[0].h, 'hex'));
  const all = Buffer.concat(bufs);
  const put = await fetch(API + '/r2/buckets/' + BUCKET + '/objects/' + f.id, { method: 'PUT', headers: { ...H, 'content-type': f.type || 'application/octet-stream' }, body: all });
  const pj = await put.json().catch(() => ({}));
  if (!put.ok || !pj.success || +pj.result.size !== all.length) throw new Error(f.id + ': R2 did not take it (' + put.status + ')');
  await q("UPDATE files SET data=x'' WHERE id=?1", [f.id]);
  if (parts.length > 1) await q("DELETE FROM files WHERE id > ?1 || '.' AND id < ?1 || '/'", [f.id]);
  return all.length;
}

const todo = await q("SELECT id, owner, type, created_at FROM files WHERE instr(id, '.') = 0 AND LENGTH(data) > 0 ORDER BY created_at LIMIT ?1", [cmd === 'run' ? max : 1000]);
if (cmd === 'list') {
  console.log(JSON.stringify({ toMove: todo.length, sample: todo.slice(0, 5).map(f => f.id + ' ' + f.type) }));
} else if (cmd === 'run') {
  let n = 0, bytes = 0;
  for (const f of todo) {
    try { bytes += await moveOne(f); n++; } catch (e) { console.error(String(e.message || e)); }
  }
  console.log(JSON.stringify({ moved: n, of: todo.length, mb: Math.round(bytes / 1048576) }));
} else {
  console.error('Usage: node move-to-r2.mjs list | run [--max 50]');
  process.exit(1);
}
