// PDF/CSV/Excel place import: staff upload a PDF, CSV or Excel (.xlsx) file of places in the admin panel (Review → 📄 Import places from a PDF), saved as
// pdfimp/<id> with the PDF stored privately (owner "pdfimp"). The hourly job follows docs/PDF-IMPORT.md and uses:
//   node pdf-import.mjs list <folder>          -> JSON of waiting jobs; each file is saved as <folder>/<id>.pdf, .csv or .xlsx
//   node pdf-import.mjs start <id>             -> marks the job "working"
//   node pdf-import.mjs progress <id> <file>   -> saves the place list with ticks: [{name, done, step}]
//   node pdf-import.mjs submit <id> <file>     -> sends finished places to the review box (aisub) and marks the job done
//   node pdf-import.mjs fail <id> "<why>"      -> marks the job failed with a short reason
// submit's file: [{title, place_name, category, summary, body, latitude, longitude, sources:[[name,url]],
//                  photo:{path, caption, credit, ai:true|false}}]
// Nothing is ever published: every place waits for staff to approve it.
// Needs NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
import { r2Get } from './r2.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const [cmd, id, arg] = process.argv.slice(2);
const CMDS = ['list', 'start', 'progress', 'submit', 'fail'];
if (!ACCOUNT || !TOKEN || !CMDS.includes(cmd)) { console.error('Usage: node pdf-import.mjs list <folder> | start <id> | progress <id> <file> | submit <id> <file> | fail <id> "<why>"'); process.exit(1); }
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
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
const put = (p, d, by) => q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
  [p, p.split('/')[0], JSON.stringify(d), Date.now(), by || 'pdf-import']);
const read = async p => { const r = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', [p]))[0]; return r ? JSON.parse(r.data) : null; };
const JOB = /^p[a-z0-9]{4,20}$/, FILE = /^\/api\/file\/(f[A-Za-z0-9]{10,20})$/;
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null;
const job = async () => {
  if (!JOB.test(id || '')) { console.error('That job id isn\'t right.'); process.exit(1); }
  const j = await read('pdfimp/' + id);
  if (!j) { console.error('No such job:', id); process.exit(1); }
  return j;
};
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));

if (cmd === 'list') {
  if (!id) { console.error('Give a folder to save the PDFs in.'); process.exit(1); }
  fs.mkdirSync(id, { recursive: true });
  const rows = await q("SELECT path, data FROM docs WHERE coll='pdfimp' AND del=0 AND json_extract(data,'$.status') IN ('waiting','working')");
  const out = [];
  for (const r of rows) {
    const j = JSON.parse(r.data), jid = r.path.slice(7), m = FILE.exec(j.file || '');
    if (!m) { out.push({ id: jid, error: 'no PDF file' }); continue; }
    const parts = await q("SELECT type, hex(data) h FROM files WHERE (id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')) AND owner='pdfimp' ORDER BY id", [m[1]]);
    if (!parts.length) { out.push({ id: jid, error: 'the file is missing' }); continue; }
    let buf = Buffer.concat(parts.map(p => Buffer.from(p.h, 'hex')));
    if (!buf.length) buf = await r2Get(m[1]); // moved to R2 storage
    const ext = { 'application/pdf': 'pdf', 'text/csv': 'csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx' }[parts[0].type];
    if (!ext) { out.push({ id: jid, error: 'not a PDF, CSV or Excel file' }); continue; }
    const file = path.join(id, jid + '.' + ext);
    fs.writeFileSync(file, buf);
    out.push({ id: jid, name: j.name, note: j.note || '', status: j.status, kind: ext, file, bytes: buf.length, places: j.places || [] });
  }
  console.log(JSON.stringify(out, null, 1));
} else if (cmd === 'start') {
  const j = await job(); await put('pdfimp/' + id, { ...j, status: 'working', started: Date.now() }); console.log('Working on', j.name);
} else if (cmd === 'fail') {
  const j = await job(); await put('pdfimp/' + id, { ...j, status: 'failed', why: str(arg, 200) }); console.log('Marked failed:', j.name);
} else if (cmd === 'progress') {
  const j = await job(), list = readJson(arg);
  const places = (Array.isArray(list) ? list : []).slice(0, 200).map(p => ({ name: str(p.name, 120), done: p.done === true, step: str(p.step, 80) })).filter(p => p.name);
  await put('pdfimp/' + id, { ...j, status: 'working', places });
  console.log('Saved', places.filter(p => p.done).length, 'of', places.length, 'ticked');
} else if (cmd === 'submit') {
  const j = await job(), list = readJson(arg);
  if (!Array.isArray(list) || !list.length) { console.error('No places in', arg); process.exit(1); }
  let n = 0;
  for (const e of list.slice(0, 200)) {
    const title = str(e.title || e.place_name, 160), text = String(e.body || e.summary || '').trim().slice(0, 20000);
    const lat = num(e.latitude, 49, 61), lng = num(e.longitude, -9, 2);
    if (!title || !text || lat === null || lng === null) { console.error('Skipped (needs a title, text and a UK location):', title || '(no title)'); continue; }
    const aid = 'ai' + crypto.randomBytes(9).toString('base64url').replace(/[-_]/g, 'x').slice(0, 12);
    const photos = [];
    const ph = e.photo;
    if (ph && ph.path && fs.existsSync(ph.path)) {
      const buf = fs.readFileSync(ph.path), type = /\.png$/i.test(ph.path) ? 'image/png' : /\.webp$/i.test(ph.path) ? 'image/webp' : 'image/jpeg';
      if (buf.length > 2 * 1024 * 1024) { console.error('Photo over 2 MB, skipped for', title); }
      else {
        const fid = 'f' + crypto.randomBytes(12).toString('base64url').replace(/[-_]/g, 'x').slice(0, 14);
        // private until approved, like every AI-helper photo (owner "aipend:<id>")
        await q('INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,?2,?3,unhex(?4),?5)', [fid, 'aipend:' + aid, type, buf.toString('hex'), Date.now()]);
        const caption = ph.ai ? 'This is an AI generated picture - add your own' : str([ph.caption, ph.credit].filter(Boolean).join(' '), 300);
        photos.push({ url: '/api/file/' + fid, name: path.basename(ph.path).slice(0, 120), caption });
      }
    }
    const src = (Array.isArray(e.sources) ? e.sources : []).filter(s => Array.isArray(s) && /^https:\/\//.test(s[1] || '')).slice(0, 6);
    const body = text + (src.length ? '\n\nSources: ' + src.map(s => str(s[0], 120) + ' (' + str(s[1], 300) + ')').join('; ') : '');
    const aiPic = !!(ph && ph.ai && photos.length);
    await put('aisub/' + aid, { status: 'pending', source: 'pdf', title, place: str(e.place_name || title, 160), cat: str(e.category, 30), lat, lng,
      summary: str(e.summary, 600), text: body, photos, ...(aiPic ? { aiPic: true } : {}), by: 'PDF import: ' + str(j.name, 80), sent: new Date().toISOString(), t: Date.now() }, 'pdf-import');
    n++;
  }
  const places = (j.places || []).map(p => ({ ...p, done: true, step: '' }));
  await put('pdfimp/' + id, { ...j, status: 'done', places, sent: n, finished: Date.now() });
  console.log('Sent', n, 'places to the review box from', j.name);
}
