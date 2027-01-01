// Makes staff videos into Reels. Staff schedule a video post in the admin panel (Social posts → "Your own photo or
// video post"); that saves spost/<id> with make:{src, place, note} and no video yet, and the site waits. This script
// finds those posts, fetches the original video from the site's database, and makes a 1080×1920 Reel of up to
// REEL_MAX seconds: the footage fitted whole (never cropped) on the brand's near-black, the place name at the top and
// the web address at the bottom, with the clip's own sound or, if it has none, a soft music bed. It stores the Reel
// and a cover picture, and fills in the post's video and cover so the site posts it at its time.
// Run (every hour): NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node make-reels.mjs
import { r2Get } from './r2.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const DB_NAME = 'magpye-map', SITE = 'https://themagpyemap.co.uk', CHUNK = 450000;
const REEL_MAX = 60, REEL_MIN = 3, FONT = path.join(HERE, 'fonts', 'PlusJakartaSans.ttf');
if (!process.env.REEL_TEST && (!ACCOUNT || !TOKEN)) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }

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
let db;
const q = async (sql, params = []) => {
  db ||= (await api('')).find(d => d.name === DB_NAME);
  if (!db) throw new Error('Database not found: ' + DB_NAME);
  return (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
};
const putDoc = (p, d) => q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
  [p, p.split('/')[0], JSON.stringify(d), Date.now(), 'reel-maker']);
const note = (id, ok, title, msg) => putDoc('snote/' + id + '-make', { t: Date.now(), plat: 'all', ok, title: String(title).slice(0, 120), msg });

async function readFile(id) {
  const head = (await q('SELECT type FROM files WHERE id=?1', [id]))[0];
  if (!head) throw new Error('the video file is missing');
  const ids = [id, ...(await q("SELECT id FROM files WHERE id > ?1 || '.' AND id < ?1 || '/' ORDER BY id", [id])).map(r => r.id)];
  const parts = [];
  for (const pid of ids) parts.push(Buffer.from((await q('SELECT hex(data) AS h FROM files WHERE id=?1', [pid]))[0].h, 'hex'));
  const buf = Buffer.concat(parts);
  return buf.length ? buf : r2Get(id); // moved to R2 storage
}
async function storeFile(buf, type) {
  const id = 'f' + crypto.randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, 'x').slice(0, 12);
  for (let k = 0; k * CHUNK < buf.length; k++) {
    const pid = k ? id + '.' + String(k).padStart(3, '0') : id;
    await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,unhex(?3),?4)", [pid, type, buf.subarray(k * CHUNK, (k + 1) * CHUNK).toString('hex'), Date.now()]);
  }
  return SITE + '/api/file/' + id;
}
// text for ffmpeg's drawtext: keep letters, digits and simple punctuation only
const safe = t => String(t || '').replace(/[^\p{L}\p{N} ,.&'()-]/gu, '').replace(/'/g, '’').slice(0, 40).trim();
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', f]).toString());

function makeReel(src, place, dir) {
  const info = probe(src), secs = Math.min(REEL_MAX, Math.floor(+info.format.duration || 0));
  if (secs < REEL_MIN) throw new Error('the video is shorter than ' + REEL_MIN + ' seconds');
  const hasSound = (info.streams || []).some(s => s.codec_type === 'audio');
  const out = path.join(dir, 'reel.mp4'), cover = path.join(dir, 'cover.jpg');
  const vf = `scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x14181A,fps=30,`
    + `drawtext=fontfile=${FONT}:text='${safe(place)}':fontcolor=white:fontsize=64:x=(w-tw)/2:y=150:box=1:boxcolor=0x14181A@0.6:boxborderw=24,`
    + `drawtext=fontfile=${FONT}:text='themagpyemap.co.uk':fontcolor=white:fontsize=46:x=(w-tw)/2:y=h-230,`
    + `fade=t=in:d=0.5,fade=t=out:st=${secs - 0.8}:d=0.8,format=yuv420p`;
  const audio = hasSound ? ['-map', '0:a:0', '-af', `afade=t=out:st=${secs - 1}:d=1`]
    : ['-f', 'lavfi', '-t', String(secs), '-i', `aevalsrc='0.08*(0.5-0.5*cos(2*PI*mod(t,3)/3))*(sin(2*PI*220*t)+0.8*sin(2*PI*261.63*t)+0.7*sin(2*PI*329.63*t))':s=44100`];
  const args = ['-y', '-loglevel', 'error', '-i', src, ...(hasSound ? [] : audio), '-t', String(secs), '-map', '0:v:0',
    ...(hasSound ? audio : ['-map', '1:a:0', '-af', `lowpass=f=1800,afade=t=out:st=${secs - 1.5}:d=1.5`]),
    '-vf', vf, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '21', '-maxrate', '8M', '-bufsize', '16M',
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-movflags', '+faststart', out];
  execFileSync('ffmpeg', args);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.min(1, secs / 2)), '-i', out, '-frames:v', '1', '-q:v', '3', cover]);
  return { out, cover, secs };
}

// REEL_TEST=<video file> makes one Reel next to it without touching the database, to check the layout
if (process.env.REEL_TEST) {
  const r = makeReel(process.env.REEL_TEST, process.env.REEL_PLACE || 'Pennington Flash', path.dirname(process.env.REEL_TEST));
  console.log('made', r.out, r.secs + 's'); process.exit(0);
}
const todo = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND json_extract(data,'$.make.src') IS NOT NULL AND COALESCE(json_extract(data,'$.video'),'')='' AND json_extract(data,'$.make.err') IS NULL");
let made = 0;
for (const row of todo) {
  const d = JSON.parse(row.data), id = row.path.slice(6), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  try {
    const fid = (String(d.make.src).match(/\/api\/file\/(f[A-Za-z0-9]{10,20})$/) || [])[1];
    if (!fid) throw new Error('the video link is not one of the site’s files');
    const src = path.join(dir, 'src');
    fs.writeFileSync(src, await readFile(fid));
    const r = makeReel(src, d.make.place || d.title, dir);
    const video = await storeFile(fs.readFileSync(r.out), 'video/mp4'), cover = await storeFile(fs.readFileSync(r.cover), 'image/jpeg');
    const now = JSON.parse((await q('SELECT data FROM docs WHERE path=?1', [row.path]))[0].data);
    await putDoc(row.path, { ...now, video, cover, make: { ...now.make, done: Date.now(), secs: r.secs } });
    await note(id, true, d.title, '🎬 Reel ready (' + r.secs + ' s), going out ' + new Date(+d.when).toUTCString().slice(0, 22));
    made++; console.log(id, 'made', r.secs + 's');
  } catch (e) {
    const msg = String(e && e.message || e).split('\n')[0].slice(0, 160);
    await putDoc(row.path, { ...d, make: { ...d.make, err: msg } });
    await note(id, false, d.title, 'The Reel couldn’t be made: ' + msg);
    console.log(id, 'failed:', msg);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
console.log(`Reels to make: ${todo.length}, made: ${made}`);
