// Frees database space by removing our stored copies of social videos once they have been posted everywhere they
// were ticked for (Steve, 23 Dec 2026: "once video is uploaded, site data of the video can be removed"). The posts stay
// on Instagram, Facebook, YouTube and TikTok; only our copy goes. Videos still waiting, still processing, or that failed
// on any platform are kept, so they can be tried again. We wait 2 hours after the posting time so every platform is done.
//   node prune-videos.mjs        -> lists what would be removed (changes nothing)
//   node prune-videos.mjs run    -> removes those video files and notes it on each post (vidGone)
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node prune-videos.mjs [run]
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DB_NAME = 'magpye-map';
const RUN = process.argv[2] === 'run', WAIT_MS = 2 * 3600e3;
if (!ACCOUNT || !TOKEN || (process.argv[2] && !RUN)) { console.error('Usage: node prune-videos.mjs [run]'); process.exit(1); }
const api = async (p, body) => {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      const j = await r.json();
      if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
      return j.result;
    } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 2000 * (tries + 1))); }
  }
};
const dbId = (await api('')).find(d => d.name === DB_NAME).uuid;
const q = async (sql, params = []) => (await api('/' + dbId + '/query', { sql, params }))[0].results;

const R2 = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/r2/buckets/magpye-media/objects/`;
const r2Size = async id => { const r = await fetch(R2 + id, { headers: { Authorization: 'Bearer ' + TOKEN } }); if (!r.ok) return 0; const b = await r.arrayBuffer(); return b.byteLength; };
const r2Delete = async id => { const r = await fetch(R2 + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + TOKEN } }); if (!r.ok && r.status !== 404) throw new Error('R2 delete ' + id + ': ' + r.status); };
const now = Date.now(), cut = now - WAIT_MS;
const posts = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0");
const fileOf = s => (/^https:\/\/themagpyemap\.co\.uk\/api\/file\/(f[A-Za-z0-9]{10,20})$/.exec(String(s.video || '')) || [])[1];
const users = {}; // file id -> posts using it
const fileAt = u => (/^https:\/\/themagpyemap\.co\.uk\/api\/file\/(f[A-Za-z0-9]{10,20})$/.exec(String(u || '')) || [])[1];
for (const r of posts) { const s = JSON.parse(r.data); for (const f of new Set([fileOf(s), fileAt(s.ytVideo)].filter(Boolean))) (users[f] ||= []).push({ path: r.path, s }); } // the OMG Exploring copy goes too
const PLATS = ['ig', 'fb', 'yt', 'li', 'fbm', 'tt'];
// every platform the post is ticked for must be done, not just the ones tried so far (23 Dec 2026: a video was removed
// after Instagram and Facebook, before YouTube had its turn). LinkedIn is on hold (Steve: its own content later).
const ticked = s => PLATS.filter(k => k !== 'li' && (s.on ? s.on[k] === true : k === 'ig' || k === 'fb'));
const posted = s => { const res = s.res || {}, want = ticked(s); return s.ok && +s.when < cut && want.length > 0 && want.every(k => res[k] && res[k].st === 'done'); };
const gone = [];
for (const [f, list] of Object.entries(users)) {
  if (!list.every(({ s }) => posted(s) && !s.vidGone)) continue; // every post using this file is posted and old enough
  const rows = await q("SELECT id, LENGTH(data) n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [f]);
  if (!rows.length) continue;
  // a file moved to R2 storage keeps an empty row; its bytes live in the "magpye-media" bucket (move-to-r2.mjs)
  const r2 = rows.some(r => r.id === f && !+r.n);
  const n = rows.reduce((a, r) => a + +r.n, 0) + (r2 ? await r2Size(f) : 0);
  gone.push({ f, mb: +(n / 1e6).toFixed(1), r2, posts: list.map(x => x.path) });
}
console.log(JSON.stringify({ run: RUN, videos: gone.length, freeMB: +gone.reduce((a, g) => a + g.mb, 0).toFixed(1), list: gone }, null, 1));
if (RUN) {
  for (const g of gone) {
    if (g.r2) await r2Delete(g.f);
    await q("DELETE FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [g.f]);
    for (const p of g.posts) await q("UPDATE docs SET data=json_set(data,'$.vidGone',?2), t=?2 WHERE path=?1", [p, now]);
  }
  console.log('Removed', gone.length, 'videos.');
}
