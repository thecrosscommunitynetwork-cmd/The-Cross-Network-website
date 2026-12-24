// Loads one week of planned posts into the admin panel's "Social posts" box, waiting for approval.
// Reads <week folder>/queue.json (written by that week's queue.js) and saves one spost/<week>-<post id> document per
// post, with ok:false, so nothing goes out until staff press "Approve this week". Posts already approved or already
// posted are left alone. Also marks any staff photos and footage the week used (USED=<smedia id>,<smedia id>…) and
// can leave a short report line in the box (REPORT="…") and last week's results for the "How it's going" panel
// (PERF=<file.json>).
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node load-week.mjs week-2026-12-13
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const dir = process.argv[2];
if (!ACCOUNT || !TOKEN || !dir) { console.error('Usage: CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… node load-week.mjs <week folder>'); process.exit(1); }
const week = (dir.match(/(\d{4}-\d{2}-\d{2})/) || [])[1];
if (!week) { console.error('The folder name must contain the week start date, like week-2026-12-13.'); process.exit(1); }
const queue = JSON.parse(fs.readFileSync(path.join(HERE, dir, 'queue.json'), 'utf8'));
const FILE = /^https:\/\/themagpyemap\.co\.uk\/api\/file\/[A-Za-z0-9_-]{4,60}$/;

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
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
const put = (p, d) => q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
  [p, p.split('/')[0], JSON.stringify(d), Date.now(), 'weekly-posts']);

let saved = 0, kept = 0;
for (const x of queue) {
  const when = x.when < 1e12 ? x.when * 1000 : x.when;
  const media = [x.video, x.cover, ...(x.images || [])].filter(Boolean);
  if (media.some(u => !FILE.test(u))) throw new Error(x.id + ': every picture and video must be stored on the site first (run upload.mjs).');
  if (x.kind === 'reel' ? !x.video : !(x.images || []).length) throw new Error(x.id + ': missing its video or pictures.');
  const p = `spost/${week}-${x.id}`;
  const old = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', [p]))[0];
  const was = old ? JSON.parse(old.data) : null;
  if (was && (was.ok || Object.values(was.res || {}).some(r => r && (r.st === 'done' || r.st === 'wait')))) { kept++; continue; }
  await put(p, { week, when, kind: x.kind, title: String(x.title || '').slice(0, 120), ig: x.ig, fb: x.fb, images: x.images || [],
    video: x.video || '', cover: x.cover || '', ...(x.yt ? { yt: { title: String(x.yt.title || x.title || '').slice(0, 100), desc: String(x.yt.desc || '').slice(0, 4900), tags: (x.yt.tags || []).slice(0, 15) } } : {}),
    ...(x.brand ? { brand: String(x.brand).slice(0, 10) } : {}), ...(x.site ? { site: String(x.site).slice(0, 200) } : {}),
    on: { ig: true, fb: true, yt: x.kind === 'reel' }, ok: false });
  saved++;
}
for (const id of (process.env.USED || '').split(',').map(s => s.trim()).filter(Boolean)) {
  const row = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', ['smedia/' + id]))[0];
  if (!row) { console.warn('No staff media called', id); continue; }
  const d = JSON.parse(row.data);
  d.used = [...new Set([...(d.used || []), week])];
  await put('smedia/' + id, d);
}
// PERF=<file.json>: last week's results for the "How it's going" panel (see WEEKLY.md step 1 for the shape)
if (process.env.PERF) { const perf = JSON.parse(fs.readFileSync(process.env.PERF, 'utf8')); await put(`sperf/${week}`, { ...perf, week, t: Date.now() }); }
if (process.env.REPORT) await put(`snote/report-${week}`, { t: Date.now(), ok: true, msg: '📊 Weekly report', title: process.env.REPORT.slice(0, 300) });
console.log(`Week ${week}: ${saved} posts waiting for approval, ${kept} left as they were.`);
