// LinkedIn advert videos (Steve, 24 Dec 2026): adverts only, 3 a day, to Steve's own LinkedIn profile (his chosen
// exception, only posts ticked LinkedIn), each ending "Message us for a quote". Topics: drone services, web development,
// heritage (incl. The Magpye Map), branding, flyers and business cards.
// 1. Renders each advert in ads.json with ../story/story.js (our own photos and screenshots, an AI voice that is labelled).
// 2. Stores the video and a cover picture on the site (R2 storage) and saves one spost/<label>-li-<id> post per advert,
//    ticked for LinkedIn only and waiting for Steve's Approve. All of a batch share one label, so one tap approves them.
// Times: 3 a day at odd times (08:47, 12:19, 17:23 UK), on the next free days after the last LinkedIn advert planned.
// It never approves or posts anything.
//   PIPER=<piper command> NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... NODE_PATH=$(npm root -g) node build.mjs [--from YYYY-MM-DD] [d1 w1 …]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STORY = path.join(HERE, '..', 'story');
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
if (!ACCOUNT || !TOKEN) { console.error('Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID'); process.exit(1); }
const SITE = 'https://thecrossnetwork.co.uk', FILES = 'https://themagpyemap.co.uk/api/file/', VOICE = 3; // Cora
const SLOTS = ['08:47', '12:19', '17:23'];
const voice = JSON.parse(fs.readFileSync(path.join(STORY, 'voices.json'), 'utf8')).voices.find(v => v.n === VOICE);
const { ads } = JSON.parse(fs.readFileSync(path.join(HERE, 'ads.json'), 'utf8'));
const args = process.argv.slice(2), fromAt = args.indexOf('--from');
const FROM = fromAt >= 0 ? args[fromAt + 1] : '';
const only = new Set(args.filter((a, i) => !a.startsWith('--') && !(fromAt >= 0 && i === fromAt + 1)));
const TAGS = {
  Drone: ['#DroneServices', '#AerialPhotography', '#RoofInspection'],
  Websites: ['#WebDesign', '#LocalSEO', '#SmallBusinessUK'],
  Print: ['#PrintDesign', '#Flyers', '#BusinessCards'],
  Heritage: ['#LocalHistory', '#Heritage', '#FamilyHistory'],
  'Design & branding': ['#LogoDesign', '#Branding', '#SmallBusinessUK'],
};
const tags = svc => ['#Wigan', '#WiganBusiness', ...(TAGS[svc] || []), '#TheCrossNetwork'].join(' ');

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
async function store(id, file, type) { // into R2, with the file's row (contents empty: they live in R2)
  const buf = fs.readFileSync(file);
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/r2/buckets/magpye-media/objects/${id}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': type }, body: buf });
  const j = await r.json(); if (!j.success || +j.result.size !== buf.length) throw new Error('R2 upload failed: ' + id);
  await q("INSERT OR REPLACE INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,x'',?3)", [id, type, Date.now()]);
  return FILES + id;
}

// the next free slots after the last LinkedIn advert already planned
const planned = (await q("SELECT data FROM docs WHERE coll='spost' AND del=0 AND path LIKE 'spost/LinkedIn-%'")).map(r => +JSON.parse(r.data).when);
let day = FROM || new Date(Math.max(Date.now(), ...planned)).toISOString().slice(0, 10), slot = 0;
const nextWhen = () => {
  for (;;) {
    const t = Date.parse(day + 'T' + SLOTS[slot] + ':00Z'); // December–March: UK time is UTC
    if (++slot === SLOTS.length) { slot = 0; day = new Date(Date.parse(day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); }
    if (t > Date.now() + 30 * 60e3 && !planned.some(w => Math.abs(w - t) < 60e3)) return t;
  }
};
const label = 'LinkedIn-' + day;
fs.mkdirSync(path.join(HERE, 'reels'), { recursive: true });
const note = `Voice: ${voice.narrator}, an AI narrator (${voice.credit.replace(/^Voice: /, '')}). Photos and screenshots are our own.`;
let made = 0;
for (const ad of ads) {
  if (only.size && !only.has(ad.id)) continue;
  const p = `spost/${label}-li-${ad.id}`;
  const reel = path.join(HERE, 'reels', ad.id + '.mp4'), cover = path.join(HERE, 'reels', ad.id + '.jpg');
  const link = ad.site || `${SITE}/${ad.page ? ad.page + '/' : ''}`;
  const spec = path.join(HERE, ad.id + '.json');
  fs.writeFileSync(spec, JSON.stringify({ headline: ad.headline, real: true, aiText: 'AI voice', brand: 'The Cross Network', url: 'thecrossnetwork.co.uk',
    voice: VOICE, hook: ad.hook, endQ: 'Message us for a quote', endF: 'The Cross Community Network CIC, Wigan',
    endVo: 'Message us for a quote, or visit the cross network dot co dot uk.', scenes: ad.scenes }, null, 1));
  try { console.log(execFileSync('node', [path.join(STORY, 'story.js'), spec, reel], { encoding: 'utf8' }).trim().split('\n')[0]); }
  finally { fs.unlinkSync(spec); }
  const tmp = reel.replace(/\.mp4$/, '-m.mp4'); // title, description and website inside the video file
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', reel, '-c', 'copy', '-metadata', `title=${ad.headline} | The Cross Network`, '-metadata', 'artist=The Cross Community Network CIC',
    '-metadata', `comment=${ad.hook} Message us for a quote: ${link}`, '-metadata', `description=${ad.scenes.map(x => x.line).join(' ')}`, '-metadata', 'copyright=The Cross Community Network CIC', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, reel);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.5', '-i', reel, '-frames:v', '1', '-q:v', '3', cover]);
  const stamp = label.slice(-5).replace('-', '');
  const video = await store(`fli${stamp}${ad.id}reel`, reel, 'video/mp4'), coverUrl = await store(`fli${stamp}${ad.id}cover`, cover, 'image/jpeg');
  const text = [`${ad.headline} | The Cross Network, Wigan`, '', ad.hook, ...ad.scenes.map(s => s.line), '', `Message us for a quote: ${link}`, note, '', tags(ad.service)].join('\n');
  const when = nextWhen();
  await q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
    [p, 'spost', JSON.stringify({ week: label, when, kind: 'reel', title: 'LinkedIn: ' + ad.headline, li: text, fb: text, ig: text, images: [], video, cover: coverUrl,
      brand: 'tccn', site: link, on: { ig: false, fb: false, yt: false, li: true, fbm: false, tt: false }, ok: false }), Date.now(), 'linkedin-ads']);
  console.log('saved', p.slice(6), '|', new Date(when).toISOString().slice(0, 16).replace('T', ' '), 'UK');
  made++;
}
console.log(JSON.stringify({ label, made }));
