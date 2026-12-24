// OMG Exploring daily videos (Steve, 23 Dec 2026): 3 map places a day, "Did you know? In <place> there's…".
// For one day's folder (omg-daily/<YYYY-MM-DD>/stories.json, written from each place's page on the map, legends said as legends):
//  1. renders each story video with ../story/story.js from the AI pictures made by ../week-2026-12-20/stories/gen2.py,
//  2. stores the video and its cover on the site (files table, in pieces),
//  3. saves each one as a post waiting for Steve's approval (ok:false), marked story:true. Nothing posts until he approves.
// The hourly job's omg-endcard.mjs then makes the OMG Exploring copy that ends "OMG Exploring is affiliated with The Magpye Map".
// The pictures and voices are AI, and every caption says so.
// Run: AIDIR=<pictures folder> PIPER=<piper> NODE_PATH=$(npm root -g) NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… \
//      node make.mjs <YYYY-MM-DD> [--render-only]
// The folder is one batch (usually up to 12 videos, Steve 23 Dec 2026: keep about 12 spares ready, see stock.mjs and config.json).
// Times: each video gets the next free day after the last OMG video already planned, config.json perDay a day, at varied
// odd-minute times in the afternoon and evening (Steve likes times that don't look automated). TIMES=18:17,20:29 forces fixed
// times on the batch date instead. picks.json in the folder chooses picture 1 or 2 per scene.
// Every video in a batch shares one label (week "OMG-<date>"), so "Approve all the rest" approves the whole batch in one tap.
// Videos are squeezed to 720p (about 4 MB) so a stock of 12 fits the free database.
// Specials (Steve, 23 Dec 2026: Christmas Day and New Year's Day): stories.json can set "week" (the batch label) and "byUser"
// (e.g. "specials", so they don't count towards the OMG stock); a story can set "at" ("2026-12-25T10:07" UK time), "credit"
// (a source line for the captions) and "kind": "greeting" (a festive greeting: own captions, not a place story, so it never
// goes to OMG Exploring, which takes place story videos only).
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
const cfg = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json'), 'utf8')), FIXED = process.env.TIMES ? process.env.TIMES.split(',') : null;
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
  const specFile = path.join(DIR, `${st.id}.json`), big = path.join(DIR, 'reels', `${st.id}-full.mp4`), mp4 = path.join(DIR, 'reels', `${st.id}.mp4`);
  fs.writeFileSync(specFile, JSON.stringify({ headline: st.headline, ai: true, endH: 'Find more on the map.', voice: st.voice, hook: st.hook, endQ: st.endQ,
    endVo: st.endSay || 'Find more places like this on The Magpye Map dot co dot uk. Follow for more.', scenes }, null, 1));
  console.log(execFileSync('node', [path.join(STORY, 'story.js'), specFile, big], { encoding: 'utf8' }).trim().split('\n')[0]);
  fs.unlinkSync(specFile);
  fs.renameSync(big.replace(/\.mp4$/, '-cover.jpg'), mp4.replace(/\.mp4$/, '-cover.jpg'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', big, '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', mp4]);
  fs.unlinkSync(big);
  const story = st.scenes.map(s => s.line).join(' '), link = st.page ? `${SITE}/places/${st.page}/` : SITE + '/', tags = TAGS[st.tags] || TAGS.her;
  const told = `Told by ${v.narrator}, one of the Magpye Map's AI narrators. ${v.credit}` + (st.credit ? `\n${st.credit}` : '');
  if (st.kind === 'greeting') {
    const gt = (st.tagList || ['#MagpyeMap', '#TheCrossNetwork', '#Wigan', '#CommunityInterestCompany']).join(' ');
    const words = `${st.headline} ${st.emoji || '✨'}\n\n${story}\n\n${st.endQ}\n\nVoiced by ${v.narrator}, an AI narrator. The pictures are AI-made scenes, not real photos. ${v.credit}`;
    made.push({ st, k, mp4, cover: mp4.replace(/\.mp4$/, '-cover.jpg'), special: true, item: { kind: 'reel', story: false, title: st.headline,
      ig: `${words}\n\nThe Magpye Map is free: link in bio.\n\n${gt}`, fb: `${words}\n\nThe Magpye Map is free: ${SITE}\nThe Cross Network: https://thecrossnetwork.co.uk\n\n${gt}` } });
    return;
  }
  made.push({ st, k, mp4, cover: mp4.replace(/\.mp4$/, '-cover.jpg'), item: {
    kind: 'reel', story: true, title: st.headline,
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

// times: fixed ones on the batch date, or the next free days after the last OMG video already planned
const DAY = 864e5, iso = t => new Date(t).toISOString().slice(0, 10);
// approved posts carry Steve's account in by_user, so find OMG posts by their batch label as well
const planned = (await q(`SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND (by_user='omg-daily' OR data LIKE '%"week":"OMG-%')`)).filter(r => !r.path.startsWith(`spost/${day}-`)).map(r => +JSON.parse(r.data).when || 0);
let next = Math.max(Date.now(), ...planned);
let d0 = iso(next + DAY); // start the day after the last planned one (or tomorrow)
if (planned.length && iso(Math.max(...planned)) >= iso(Date.now())) {
  const onLast = planned.filter(t => iso(t) === iso(Math.max(...planned))).length;
  if (onLast < cfg.perDay) d0 = iso(Math.max(...planned)); // finish filling the last day first
}
// afternoon and evening windows; minutes vary by date and slot and are always odd, so it doesn't look automated
const WIN = [[17, 5, 115], [20, 5, 110], [12, 5, 115], [15, 5, 80]];
const slotsFor = (d, used) => {
  const out = [], seed = [...d].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7);
  for (let k = 0; k < cfg.perDay; k++) {
    const [h, m0, span] = WIN[k % WIN.length]; let m = m0 + ((seed >>> (k * 5)) % span); if (m % 2 === 0) m++;
    const t = ukTime(d, `${String(h + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    if (!used.some(u => Math.abs(u - t) < 3600e3)) out.push(t);
  }
  return out.sort((a, b) => a - b);
};
let queue = [];
if (FIXED) queue = FIXED.map(hm => ukTime(day, hm));
else for (let d = d0; queue.length < made.filter(m => !m.st.at).length; d = iso(Date.parse(d + 'T12:00:00Z') + DAY)) queue.push(...slotsFor(d, planned).filter(t => t > Date.now() + 1800e3));
made.filter(m => !m.st.at).forEach((m, i) => { m.item.when = queue[i] || queue[queue.length - 1]; });
for (const m of made) if (m.st.at) m.item.when = ukTime(m.st.at.slice(0, 10), m.st.at.slice(11, 16));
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
  const d = { week: spec.week || 'OMG-' + day, ...m.item, video: await store(m.mp4, 'video/mp4'), cover: await store(m.cover, 'image/jpeg'), images: [],
    // OMG Exploring (YouTube), The Magpye Map's Facebook page and TikTok drafts; Steve can tick the TCCN Instagram and Facebook too before approving
    on: m.st.on || (m.special ? { ig: true, fb: true, fbm: true, tt: true, yt: false } : { ig: false, fb: false, fbm: true, tt: true, yt: true }), ok: false };
  await q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5', [p, 'spost', JSON.stringify(d), Date.now(), spec.byUser || 'omg-daily']);
  console.log(p, new Date(d.when).toISOString().slice(0, 16) + 'Z', d.title);
}
console.log(`${day}: ${made.length} OMG videos waiting for approval.`);
