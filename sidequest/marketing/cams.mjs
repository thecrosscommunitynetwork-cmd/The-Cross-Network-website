// Live cameras layer on the map (Steve, 25 Dec 2026).
// Public YouTube live webcams only, each placed where the camera is (from the stream's own location, or the named
// station/landmark found on OpenStreetMap). Never cameras on private homes, and never wildlife setts or nests.
//   node cams.mjs save <file.json>   -> saves the list (cams/cams.json) to the site as cams/list (staff-only)
//   node cams.mjs check              -> asks YouTube (1 unit per 50 cameras) which streams are still live, and
//                                       hides the ones that ended; they come back by themselves if they go live again
//   node cams.mjs list               -> prints the list with live/hidden
// Needs CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN (proxy-injected) and NODE_USE_ENV_PROXY=1, like the other scripts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const [cmd, file] = process.argv.slice(2);
if (!ACCOUNT || !TOKEN || !['save', 'check', 'list'].includes(cmd)) { console.error('Usage: node cams.mjs save <file.json> | check | list'); process.exit(1); }
const api = async (p, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.result;
};
const db = (await api('')).find(d => d.name === DB_NAME);
const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
const PATH = 'cams/list';
const read = async () => { const r = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', [PATH]))[0]; return r ? JSON.parse(r.data) : null; };
const put = d => q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
  [PATH, 'cams', JSON.stringify(d), Date.now(), 'cams']);
const ID = /^[A-Za-z0-9_-]{11}$/;
const clean = c => ({ y: String(c.y), n: String(c.n || '').slice(0, 90), a: String(c.a || '').slice(0, 60), ch: String(c.ch || '').slice(0, 60),
  lat: Math.round(+c.lat * 1e5) / 1e5, lng: Math.round(+c.lng * 1e5) / 1e5, src: String(c.src || '').slice(0, 120), live: c.live !== false });
const ok = c => ID.test(c.y || '') && c.n && Number.isFinite(+c.lat) && Number.isFinite(+c.lng) && +c.lat > 49 && +c.lat < 61 && +c.lng > -9 && +c.lng < 2.5;

// YouTube through the site's own Composio connection (the same ones that post to OMG Exploring and The CIC Insider).
// Found fresh each run (31 Dec 2026): a reconnected channel gets a new connection id, so none is written in here.
// Like the site, it prefers connections made through Steve's own Google key, as they have their own daily allowance.
const YT_USER = 'magpye-site';
let ytAccount = '';
async function ytAcct() {
  if (ytAccount) return ytAccount;
  const r = await fetch('https://backend.composio.dev/api/v3/connected_accounts?toolkit_slugs=youtube&user_ids=' + YT_USER + '&limit=50', { headers: { 'x-api-key': 'proxy-injected' } });
  const live = ((await r.json()).items || []).filter(a => a.status === 'ACTIVE'), own = live.filter(a => a.auth_config && a.auth_config.is_composio_managed === false);
  ytAccount = ((own.length ? own : live)[0] || {}).id || '';
  if (!ytAccount) throw new Error('No YouTube channel is connected. Reconnect one in the admin panel’s Social posts box.');
  return ytAccount;
}
async function ytVideos(ids) {
  const r = await fetch('https://backend.composio.dev/api/v3/tools/execute/proxy', { method: 'POST', headers: { 'x-api-key': 'proxy-injected', 'content-type': 'application/json' },
    body: JSON.stringify({ connected_account_id: await ytAcct(), user_id: YT_USER, method: 'GET', endpoint: 'https://www.googleapis.com/youtube/v3/videos?part=snippet,status&id=' + ids.join(',') }) });
  const j = await r.json(); const items = j && j.data && j.data.items;
  if (!Array.isArray(items)) throw new Error('YouTube check failed: ' + JSON.stringify(j).slice(0, 200));
  return items;
}

if (cmd === 'save') {
  const raw = JSON.parse(fs.readFileSync(file || path.join(HERE, 'cams', 'cams.json'), 'utf8'));
  const seen = new Set(), list = (raw.list || raw).filter(c => ok(c) && !seen.has(c.y) && seen.add(c.y)).map(clean);
  await put({ list, checked: Date.now(), t: Date.now() });
  console.log(`Saved ${list.length} cameras.`);
} else if (cmd === 'check') {
  const cur = await read(); if (!cur || !Array.isArray(cur.list)) { console.log('No cameras saved yet.'); process.exit(0); }
  const state = {};
  for (let i = 0; i < cur.list.length; i += 50) for (const v of await ytVideos(cur.list.slice(i, i + 50).map(c => c.y)))
    state[v.id] = v.snippet.liveBroadcastContent === 'live' && v.status.embeddable !== false && v.status.privacyStatus === 'public';
  let on = 0, off = 0;
  const list = cur.list.map(c => { const live = !!state[c.y]; live ? on++ : off++; return { ...c, live }; });
  await put({ ...cur, list, checked: Date.now() });
  console.log(JSON.stringify({ live: on, hidden: off, hiddenNames: list.filter(c => !c.live).map(c => c.n) }));
} else {
  const cur = await read();
  for (const c of (cur && cur.list) || []) console.log(c.live ? 'LIVE  ' : 'hidden', c.y, '|', c.n, '|', c.a, '|', c.lat, c.lng);
}
