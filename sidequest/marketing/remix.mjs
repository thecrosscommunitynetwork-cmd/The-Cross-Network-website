// Tagline remix: staff type a message in the admin panel (Social media → ✨ Tagline remix), saved as sidea/<id>.
// The hourly job writes the versions (see REMIX.md) and saves them back with this script.
//   node remix.mjs list                -> JSON of waiting taglines, each with candidate pictures
//   node remix.mjs save <id> <file>    -> saves {vars:[...]} from <file> into sidea/<id> and marks it done
//   node remix.mjs fail <id> "<why>"   -> marks it failed with a short reason
//   node remix.mjs picked              -> JSON of the versions staff starred "⭐ Use next week" and not yet used
//   node remix.mjs used <week> <id,...> -> marks those taglines' starred versions as used in that week (e.g. 2026-12-13)
// Needs NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const [cmd, id, file] = process.argv.slice(2);
if (!ACCOUNT || !TOKEN || !['list', 'save', 'fail', 'picked', 'used'].includes(cmd)) { console.error('Usage: node remix.mjs list | save <id> <file.json> | fail <id> "<reason>"'); process.exit(1); }
const api = async (p, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.result;
};
const db = (await api('')).find(d => d.name === DB_NAME);
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
const put = (p, d) => q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
  [p, p.split('/')[0], JSON.stringify(d), Date.now(), 'tagline-remix']);
const read = async p => { const r = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', [p]))[0]; return r ? JSON.parse(r.data) : null; };
const FILE = /^https:\/\/themagpyemap\.co\.uk\/(api\/file\/[A-Za-z0-9_-]{4,60}|[A-Za-z0-9_./-]+\.(webp|jpg|png))$/;
const slug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

if (cmd === 'picked') {
  const rows = (await q("SELECT path, data FROM docs WHERE coll='sidea' AND del=0 AND json_extract(data,'$.st')='done'")).map(r => ({ id: r.path.slice(6), ...JSON.parse(r.data) }));
  const out = rows.filter(r => Array.isArray(r.next) && r.next.length && !r.usedWk).map(r => ({ id: r.id, text: r.text, place: r.place || '', versions: r.next.map(i => r.vars && r.vars[i]).filter(Boolean) })).filter(r => r.versions.length);
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}
if (cmd === 'used') {
  if (!/^\d{4}-\d\d-\d\d$/.test(id || '') || !file) { console.error('Usage: node remix.mjs used <YYYY-MM-DD> <id,id,...>'); process.exit(1); }
  for (const x of file.split(',')) { const p = 'sidea/' + x.trim(), cur = await read(p); if (cur) { await put(p, { ...cur, usedWk: id }); console.log('Used in week', id + ':', cur.text); } }
  process.exit(0);
}
if (cmd === 'list') {
  const waiting = (await q("SELECT path, data FROM docs WHERE coll='sidea' AND del=0 AND json_extract(data,'$.st')='wait'")).map(r => ({ id: r.path.slice(6), ...JSON.parse(r.data) }));
  if (!waiting.length) { console.log('[]'); process.exit(0); }
  // pictures the versions may use: staff photos, members' photos with social media permission, and place photos
  const staff = (await q("SELECT data FROM docs WHERE coll='smedia' AND del=0")).map(r => JSON.parse(r.data)).filter(m => m.kind === 'photo').map(m => ({ img: m.url, place: m.place, from: 'staff' }));
  const ok = new Set();
  for (const r of await q("SELECT data FROM docs WHERE coll='inbox' AND del=0")) for (const s of (JSON.parse(r.data || '{}').subs || [])) if (s && s.k && s.marketing === true && s.age !== 'u16') ok.add(s.k);
  const members = (await q("SELECT path, data FROM docs WHERE coll='posts' AND del=0")).filter(r => ok.has(r.path.slice(6))).map(r => { const p = JSON.parse(r.data); return { img: p.img, place: p.place, title: p.title, from: 'member' }; });
  const placeDir = path.join(HERE, '..', 'site', 'dist', 'places');
  const SITE = 'https://themagpyemap.co.uk', abs = u => /^\//.test(u || '') ? SITE + u : u;
  const arcPics = [], seenArc = new Set();
  const arcAdd = (a, from) => { const im = a && a.img; if (!im || !im.src || seenArc.has(im.src)) return; seenArc.add(im.src);
    arcPics.push({ img: abs(im.src), place: (a.loc && a.loc.name) || a.t, title: a.t, credit: im.credit || '', ai: !!(im.ai || /\bAI\b/.test(im.credit || '')), from: from }); };
  try { for (const a of JSON.parse(fs.readFileSync(path.join(HERE, '..', 'articles.json'), 'utf8'))) arcAdd(a, 'archive'); } catch { /* no archive file */ }
  for (const r of await q("SELECT data FROM docs WHERE coll='arcp' AND del=0")) arcAdd(JSON.parse(r.data), 'archive');
  const poiPics = (await q("SELECT data FROM docs WHERE coll='pois' AND del=0 AND json_extract(data,'$.img') IS NOT NULL")).map(r => JSON.parse(r.data)).filter(p => !p.hidden).map(p => ({ img: abs(p.img), place: p.name, from: 'map place' }));
  for (const w of waiting) {
    const want = slug(w.place);
    const own = [];
    if (want && fs.existsSync(placeDir)) for (const d of fs.readdirSync(placeDir)) if (d.includes(want)) {
      const h = fs.readFileSync(path.join(placeDir, d, 'index.html'), 'utf8'), m = h.match(/property="og:image" content="([^"]+)"/);
      if (m) own.push({ img: m[1], place: d, from: 'place page' });
    }
    // archive story pictures and map place photos too (Steve, 25 Dec 2026: real pictures, a different one for each
    // version, never the text graphic og.png). credit goes in the caption; ai:true pictures are labelled AI there.
    w.pictures = [...own, ...staff, ...members, ...arcPics, ...poiPics].filter(x => x.img && FILE.test(x.img) && !/\/og(-maggie)?\.png$/.test(x.img)).slice(0, 120);
  }
  console.log(JSON.stringify(waiting, null, 1));
} else {
  const p = 'sidea/' + id, cur = await read(p);
  if (!cur) { console.error('No tagline called', id); process.exit(1); }
  if (cmd === 'fail') { await put(p, { ...cur, st: 'fail', err: String(file || 'Couldn’t remix it.').slice(0, 200), doneAt: Date.now() }); console.log('Marked failed:', id); process.exit(0); }
  const vars = (JSON.parse(fs.readFileSync(file, 'utf8')).vars || []).slice(0, 10).map(v => ({
    emo: String(v.emo || '').slice(0, 20), angle: String(v.angle || '').slice(0, 60), line: String(v.line || '').slice(0, 220),
    pic: String(v.pic || '').slice(0, 160), img: FILE.test(String(v.img || '')) ? v.img : '', ig: String(v.ig || '').slice(0, 1500), fb: String(v.fb || '').slice(0, 2000),
    tags: (v.tags || []).map(t => String(t)).filter(t => /^#[A-Za-z0-9_]{2,40}$/.test(t)).slice(0, 5),
    credit: String(v.credit || '').slice(0, 200), ai: v.ai === true,
  })).filter(v => v.line);
  if (vars.length < 3) { console.error('Too few versions in', file); process.exit(1); }
  await put(p, { ...cur, st: 'done', vars, doneAt: Date.now() });
  console.log(`Saved ${vars.length} versions for "${cur.text}".`);
}
