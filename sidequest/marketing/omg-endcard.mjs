// OMG Exploring copies (Steve, 23 Dec 2026): only the animated Magpye story videos go to his YouTube channel
// "OMG Exploring", and every one must END with "OMG Exploring is affiliated with The Magpye Map".
// This makes that copy for each upcoming story video (post ids ending -s<n> or -x<n>, or marked story:true)
// and saves it as the post's `ytVideo`. The site only sends a Magpye video to OMG Exploring if it has one.
// The other platforms keep the original video. It never posts or approves anything.
//   NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node omg-endcard.mjs [--dry] [--post spost/<id>]
import { r2Get } from './r2.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN, DRY = process.argv.includes('--dry');
const SITE = 'https://themagpyemap.co.uk', CHUNK = 1.9e6, FONT = path.join(HERE, 'fonts', 'PlusJakartaSans.ttf');
if (!ACCOUNT || !TOKEN) { console.error('Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID'); process.exit(1); }
const api = async (p, body) => {
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 200)); return j.result;
    } catch (e) { if (t >= 3) throw e; await new Promise(r => setTimeout(r, 2000 * (t + 1))); }
  }
};
const dbId = (await api('')).find(d => d.name === 'magpye-map').uuid;
const q = async (sql, params = []) => (await api('/' + dbId + '/query', { sql, params }))[0].results;

async function readFile(id) {
  const ids = [id, ...(await q("SELECT id FROM files WHERE id > ?1 || '.' AND id < ?1 || '/' ORDER BY id", [id])).map(r => r.id)];
  const parts = [];
  for (const pid of ids) { const row = (await q('SELECT hex(data) AS h FROM files WHERE id=?1', [pid]))[0]; if (!row) throw new Error('video missing'); parts.push(Buffer.from(row.h, 'hex')); }
  const buf = Buffer.concat(parts);
  return buf.length ? buf : r2Get(id); // moved to R2 storage
}
async function storeFile(buf) {
  const id = 'f' + crypto.randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, 'x').slice(0, 12);
  for (let k = 0; k * CHUNK < buf.length; k++) {
    const pid = k ? id + '.' + String(k).padStart(3, '0') : id;
    await q("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'social','video/mp4',unhex(?2),?3)", [pid, buf.subarray(k * CHUNK, (k + 1) * CHUNK).toString('hex'), Date.now()]);
  }
  return SITE + '/api/file/' + id;
}
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', f]).toString());

// the original video plus a 4-second ending card
export function addCard(src, out) {
  const info = probe(src), v = info.streams.find(s => s.codec_type === 'video'), hasA = info.streams.some(s => s.codec_type === 'audio');
  const W = v.width, H = v.height, fps = (v.r_frame_rate || '30/1').split('/').reduce((a, b) => a / b), D = 4;
  const fs1 = Math.round(W / 11), fs2 = Math.round(W / 20), fs3 = Math.round(W / 26);
  const txt = (t, size, y, col = 'white') => `drawtext=fontfile=${FONT}:text='${t}':fontsize=${size}:fontcolor=${col}:x=(w-text_w)/2:y=${y}:alpha='min(1,t/0.5)'`;
  const card = [txt('OMG Exploring', fs1, `h*0.34`, '#ffd166'), txt('is affiliated with', fs2, `h*0.34+${Math.round(fs1 * 1.5)}`), txt('The Magpye Map', fs1, `h*0.34+${Math.round(fs1 * 1.5 + fs2 * 1.8)}`), txt('themagpyemap.co.uk', fs3, `h*0.34+${Math.round(fs1 * 2.9 + fs2 * 1.8)}`, '#bfe3ff')].join(',');
  const args = ['-y', '-v', 'error', '-i', src,
    '-f', 'lavfi', '-i', `color=c=0x10223a:s=${W}x${H}:r=${fps}:d=${D}`,
    '-f', 'lavfi', '-t', String(D), '-i', 'anullsrc=r=44100:cl=stereo',
    ...(hasA ? [] : ['-f', 'lavfi', '-t', String(+info.format.duration || 1), '-i', 'anullsrc=r=44100:cl=stereo']),
    '-filter_complex', `[1:v]${card},format=yuv420p[cv];[0:v]format=yuv420p,setsar=1[v0];[${hasA ? '0:a' : '3:a'}]aresample=44100,aformat=channel_layouts=stereo[a0];[2:a]aformat=channel_layouts=stereo[a1];[v0][a0][cv][a1]concat=n=2:v=1:a=1[v][a]`,
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out];
  execFileSync('ffmpeg', args);
}

const isStory = (p, s) => s.story === true || /-(s|x)\d+$/.test(p);
const fileOf = u => (/^https:\/\/themagpyemap\.co\.uk\/api\/file\/(f[A-Za-z0-9]{10,20})$/.exec(String(u || '')) || [])[1];
const rows = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND json_extract(data,'$.kind')='reel'");
const todo = rows.map(r => ({ p: r.path, s: JSON.parse(r.data) })).filter(({ p, s }) => s.brand !== 'tccn' && isStory(p, s) && !s.ytVideo && !s.vidGone && fileOf(s.video) && +s.when > Date.now() - 3600e3 && +s.when < Date.now() + 24 * 3600e3 && !(s.res && s.res.yt)); // made only in the day before it posts, to save space
// --post <spost/...>: remake the OMG copy for that one story post, whatever its time (e.g. after its copy was lost)
const ONE = process.argv.includes('--post') ? process.argv[process.argv.indexOf('--post') + 1] : '';
if (ONE) { todo.length = 0; for (const r of rows) { const s = JSON.parse(r.data); if (r.path === ONE && s.brand !== 'tccn' && isStory(r.path, s) && fileOf(s.video)) todo.push({ p: r.path, s }); } }
console.log(JSON.stringify({ toMake: todo.length, posts: todo.map(t => t.p.slice(6)), dry: DRY }));
if (DRY) process.exit(0);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'omg-'));
let made = 0;
for (const { p, s } of todo) {
  try {
    const a = path.join(tmp, 'a.mp4'), b = path.join(tmp, 'b.mp4');
    fs.writeFileSync(a, await readFile(fileOf(s.video)));
    addCard(a, b);
    const url = await storeFile(fs.readFileSync(b));
    const cur = JSON.parse((await q('SELECT data FROM docs WHERE path=?1', [p]))[0].data);
    await q('UPDATE docs SET data=?2, t=?3 WHERE path=?1', [p, JSON.stringify({ ...cur, ytVideo: url, story: true }), Date.now()]);
    made++; console.log('made', p.slice(6));
  } catch (e) { console.log('failed', p.slice(6), String(e.message).slice(0, 160)); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(JSON.stringify({ made }));
