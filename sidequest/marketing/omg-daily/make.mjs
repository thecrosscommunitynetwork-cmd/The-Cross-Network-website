// OMG Exploring daily videos (Steve, 23 Dec 2026): 3 map places a day, "Did you know? In <place> there's…".
// For one day's folder (omg-daily/<YYYY-MM-DD>/stories.json, written from each place's page on the map, legends said as legends):
//  1. renders each story video with ../story/story.js from the AI pictures made by ../week-2026-12-20/stories/gen2.py,
//  2. stores the video and its cover on the site (files table, in pieces),
//  3. saves each one as a post waiting for Steve's approval (ok:false), marked story:true. Nothing posts until he approves.
// The hourly job's omg-endcard.mjs then makes the OMG Exploring copy that ends "OMG Exploring is affiliated with The Magpye Map".
// The pictures and voices are AI, and every caption says so.
// Run: AIDIR=<pictures folder> PIPER=<piper> NODE_PATH=$(npm root -g) NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… \
//      node make.mjs <YYYY-MM-DD> [--render-only]
// TIMES=18:17,20:29,21:43 sets the UK times (GMT/BST as on the day); picks.json in the day folder chooses picture 1 or 2 per scene.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STORY = path.join(HERE, '..', 'story');
const day = process.argv[2], RENDER_ONLY = process.argv.includes('--render-only');
if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) { console.error('Usage: node make.mjs <YYYY-MM-DD>'); process.exit(1); }
const DIR = path.join(HERE, day), AIDIR = process.env.AIDIR;
if (!AIDIR) { console.error('Set AIDIR to the folder of AI pictures.'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(path.join(DIR, 'stories.json'), 'utf8'));
const picks = fs.existsSync(path.join(DIR, 'picks.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'picks.json'), 'utf8')) : {};
const voices = JSON.parse(fs.readFileSync(path.join(STORY, 'voices.json'), 'utf8')).voices;
const SITE = 'https://themagpyemap.co.uk';
const TAGS = {
  hist: ['#MagpyeMap', '#OMGExploring', '#LocalHistory', '#Lancashire', '#HistoryLovers', '#DidYouKnow'],
  folk: ['#MagpyeMap', '#OMGExploring', '#Folklore', '#GhostStories', '#BritishFolklore', '#DidYouKnow'],
  anc: ['#MagpyeMap', '#OMGExploring', '#AncientBritain', '#StoneCircle', '#Prehistory', '#DidYouKnow'],
  her: ['#MagpyeMap', '#OMGExploring', '#Heritage', '#HiddenGems', '#NorthWestEngland', '#DidYouKnow'],
};
const AI_NOTE = 'Made by The Magpye Map team using AI: the pictures are AI-made scenes, not real photos, and the narrator is an AI voice. The facts come from the place\'s page on the map.';
const times = (process.env.TIMES || '18:17,20:29,21:43').split(',');
// UK time to a timestamp (GMT in winter, BST from the last Sunday in March to the last Sunday in October)
const ukTime = (d, hm) => { const t = Date.parse(`${d}T${hm}:00Z`), y = +d.slice(0, 4); const lastSun = m => { const x = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, x.getUTCDate() - x.getUTCDay(), 1); }; return t >= lastSun(2) && t < lastSun(9) ? t - 3600e3 : t; };

fs.mkdirSync(path.join(DIR, 'img'), { recursive: true }); fs.mkdirSync(path.join(DIR, 'reels'), { recursive: true });
const made = [];
spec.stories.forEach((st, k) => {
  const v = voices.find(x => x.n === st.voice);
  const scenes = st.scenes.map((sc, i) => {
    const seed = (picks[st.id] || [])[i] || 1, out = path.join(DIR, 'img', `${st.id}-${i + 1}.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(AIDIR, st.id, `${i + 1}-${seed}.png`), '-vf', 'scale=1080:1620:flags=lanczos', '-q:v', '3', out]);
    return { img: path.relative(DIR, out), line: sc.line, ...(sc.say ? { say: sc.say } : {}) };
  });
  const specFile = path.join(DIR, `${st.id}.json`), mp4 = path.join(DIR, 'reels', `${st.id}.mp4`);
  fs.writeFileSync(specFile, JSON.stringify({ headline: st.headline, ai: true, endH: 'Find more on the map.', voice: st.voice, hook: st.hook, endQ: st.endQ,
    endVo: st.endSay || 'Find more places like this on The Magpye Map dot co dot uk. Follow for more.', scenes }, null, 1));
  console.log(execFileSync('node', [path.join(STORY, 'story.js'), specFile, mp4], { encoding: 'utf8' }).trim().split('\n')[0]);
  fs.unlinkSync(specFile);
  const story = st.scenes.map(s => s.line).join(' '), link = `${SITE}/places/${st.page}/`, tags = TAGS[st.tags] || TAGS.her;
  const told = `Told by ${v.narrator}, one of the Magpye Map's AI narrators. ${v.credit}`;
  made.push({ st, k, mp4, cover: mp4.replace(/\.mp4$/, '-cover.jpg'), item: {
    kind: 'reel', story: true, when: ukTime(day, times[k] || times[times.length - 1]), title: st.headline,
    ig: `Did you know? ${st.headline} 👀\n\n${story}\n\n${st.endQ}\n\n${told}\n${AI_NOTE}\n\nFind more places like this on The Magpye Map, it's free: link in bio.\n\n${tags.join(' ')}`,
    fb: `Did you know? ${st.headline} 👀\n\n${story}\n\n${st.endQ}\n\n${told}\n${AI_NOTE}\n\nFind more places like this on The Magpye Map, it's free:\n${link}\n\n${tags.join(' ')}`,
    yt: { title: `Did you know? ${st.headline}`, desc: `${story}\n\n${st.endQ}\n\nMore about this place: ${link}\n\n${told}\n${AI_NOTE}\n\n${tags.join(' ')}`,
      tags: tags.map(t => t.slice(1)).concat(['history', 'heritage', 'folklore', 'UK history']).slice(0, 15) },
  } });
});
if (RENDER_ONLY) { console.log('Rendered', made.length, 'videos in', path.join(DIR, 'reels')); process.exit(0); }

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, CHUNK = 450000;
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }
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
async function store(file, type) {
  const buf = fs.readFileSync(file), id = 'f' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 15);
  const got = (await q("SELECT COALESCE(SUM(length(data)),0) AS n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [id]))[0].n;
  if (got !== buf.length) {
    await q("DELETE FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [id]);
    for (let k = 0; k * CHUNK < buf.length; k++) await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,unhex(?3),?4)", [k ? id + '.' + String(k).padStart(3, '0') : id, type, buf.subarray(k * CHUNK, (k + 1) * CHUNK).toString('hex'), Date.now()]);
    const n = (await q("SELECT SUM(length(data)) AS n FROM files WHERE id=?1 OR (id > ?1 || '.' AND id < ?1 || '/')", [id]))[0].n;
    if (n !== buf.length) throw new Error(`${file}: stored ${n} bytes, expected ${buf.length}`);
  }
  return SITE + '/api/file/' + id;
}
for (const m of made) {
  const p = `spost/${day}-${m.st.id}`, old = (await q('SELECT data FROM docs WHERE path=?1 AND del=0', [p]))[0];
  const was = old ? JSON.parse(old.data) : null;
  if (was && (was.ok || Object.values(was.res || {}).some(r => r && (r.st === 'done' || r.st === 'wait')))) { console.log(p, 'already approved or posted: left alone'); continue; }
  const d = { week: day, ...m.item, video: await store(m.mp4, 'video/mp4'), cover: await store(m.cover, 'image/jpeg'), images: [],
    // OMG Exploring (YouTube), The Magpye Map's Facebook page and TikTok drafts; Steve can tick the TCCN Instagram and Facebook too before approving
    on: { ig: false, fb: false, fbm: true, tt: true, yt: true }, ok: false };
  await q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5', [p, 'spost', JSON.stringify(d), Date.now(), 'omg-daily']);
  console.log(p, new Date(d.when).toISOString().slice(0, 16) + 'Z', d.title);
}
console.log(`${day}: ${made.length} OMG videos waiting for approval.`);
