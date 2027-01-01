// Web support reels (Steve, 31 Dec 2026): 50 short Instagram-style adverts for TCCN web design and website care.
// Real screen recordings of our own pages (clips/, made by rec.cjs from the built sites, prices hidden: Steve chose no
// prices), captions, a free AI voice that is labelled "AI voice", and the end card "Message us for a quote".
// No people pretend to be customers: every line comes from thecrossnetwork.co.uk/web-design/ and /questions/.
// Each reel is saved as spost/<label>-<id> with NO platform ticked and waiting for Steve's Approve ("Just make them":
// he picks where each one goes in the admin panel). Times are placeholders, 2 a day from --from (default tomorrow).
// It never approves or posts anything.
//   PIPER=<piper> NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... NODE_PATH=$(npm root -g) node build.mjs [--from YYYY-MM-DD] [--no-upload] [u01 u02 …]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STORY = path.join(HERE, '..', 'story');
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const args = process.argv.slice(2), fromAt = args.indexOf('--from'), UPLOAD = !args.includes('--no-upload');
if (UPLOAD && (!ACCOUNT || !TOKEN)) { console.error('Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID (or --no-upload)'); process.exit(1); }
const SITE = 'https://thecrossnetwork.co.uk', FILES = 'https://themagpyemap.co.uk/api/file/';
const SLOTS = ['10:41', '19:13']; // January: UK time is UTC
const voices = JSON.parse(fs.readFileSync(path.join(STORY, 'voices.json'), 'utf8')).voices;
const { ads } = JSON.parse(fs.readFileSync(path.join(HERE, 'ads.json'), 'utf8'));
const FROM = fromAt >= 0 ? args[fromAt + 1] : new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const only = new Set(args.filter((a, i) => !a.startsWith('--') && !(fromAt >= 0 && i === fromAt + 1)));
// different tags per theme, so the posts don't all crowd the same few tags (Steve, 30 Dec 2026)
const TAGS = {
  'Website care, done for you': ['#WebsiteSupport', '#WebsiteMaintenance', '#WebHosting'],
  'Not a template': ['#BespokeWebDesign', '#WebDesigner', '#HandBuilt'],
  'Get found on Google': ['#LocalSEO', '#GoogleBusinessProfile', '#SEOTips'],
  'Made for phones': ['#MobileFirst', '#ResponsiveDesign', '#Accessibility'],
  'Bookings, payments and forms': ['#OnlineBookings', '#SmallBusinessTips', '#WebDevelopment'],
  'Branding to match': ['#Branding', '#LogoDesign', '#BrandIdentity'],
  'Get Found in Wigan': ['#TheMagpyeMap', '#DronePhotography', '#ShopLocal'],
  "Pay when you're happy": ['#WebDesign', '#SmallBusinessUK', '#NoHiddenCosts'],
  'Profits back into Wigan': ['#CommunityInterestCompany', '#SocialEnterprise', '#SupportLocal'],
  'Old website? Rebuilt': ['#WebsiteRedesign', '#WebsiteRefresh', '#SEO'],
  'How long does it take?': ['#WebDesignProcess', '#NewWebsite', '#SmallBusinessUK'],
  'Social posts on autopilot': ['#SocialMediaAutomation', '#ContentMarketing', '#SocialMediaTips'],
  'Websites across the North West': ['#Leigh', '#Hindley', '#AshtonInMakerfield', '#GreaterManchester'],
  'Sell online': ['#OnlineShop', '#Ecommerce', '#ProductPhotography'],
  'Getting started is easy': ['#NewWebsite', '#StartABusiness', '#WebDesign'],
};
const tags = theme => ['#Wigan', '#WiganBusiness', ...(TAGS[theme] || ['#WebDesign']), '#TheCrossNetwork'].join(' ');

let q = null, store = null;
if (UPLOAD) {
  const api = async (p, body) => {
    for (let t = 0; ; t++) {
      try {
        const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 200)); return j.result;
      } catch (e) { if (t >= 3) throw e; await new Promise(r => setTimeout(r, 2000 * (t + 1))); }
    }
  };
  const dbId = (await api('')).find(d => d.name === 'magpye-map').uuid;
  q = async (sql, params = []) => (await api('/' + dbId + '/query', { sql, params }))[0].results;
  store = async (id, file, type) => { // into R2, with the file's row (contents empty: they live in R2)
    const buf = fs.readFileSync(file);
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/r2/buckets/magpye-media/objects/${id}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': type }, body: buf });
    const j = await r.json(); if (!j.success || +j.result.size !== buf.length) throw new Error('R2 upload failed: ' + id);
    await q("INSERT OR REPLACE INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,x'',?3)", [id, type, Date.now()]);
    return FILES + id;
  };
}

const label = 'WebReels-' + FROM;
fs.mkdirSync(path.join(HERE, 'reels'), { recursive: true });
let made = 0, n = 0;
for (const ad of ads) {
  const idx = n++;
  if (only.size && !only.has(ad.id)) continue;
  const voice = voices.find(v => v.n === ad.voice) || voices[0];
  const reel = path.join(HERE, 'reels', ad.id + '.mp4'), cover = path.join(HERE, 'reels', ad.id + '.jpg');
  const link = `${SITE}/${ad.page}/`;
  const spec = path.join(HERE, ad.id + '.json');
  fs.writeFileSync(spec, JSON.stringify({ headline: ad.headline, real: true, aiText: 'AI voice', brand: 'The Cross Network', url: 'thecrossnetwork.co.uk',
    style: 'phone', voice: ad.voice, hook: ad.hook, endQ: 'Message us for a quote', endF: 'The Cross Community Network CIC, Wigan',
    endVo: 'Message us for a quote, or visit the cross network dot co dot uk.', scenes: ad.scenes }, null, 1));
  try { console.log(ad.id, execFileSync('node', [path.join(STORY, 'story.js'), spec, reel], { encoding: 'utf8' }).trim().split('\n')[0]); }
  finally { fs.unlinkSync(spec); }
  const tmp = reel.replace(/\.mp4$/, '-m.mp4'); // title, description and website inside the video file
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', reel, '-c', 'copy', '-metadata', `title=${ad.headline} | The Cross Network`, '-metadata', 'artist=The Cross Community Network CIC',
    '-metadata', `comment=${ad.hook} Message us for a quote: ${link}`, '-metadata', `description=${ad.scenes.map(x => x.line).join(' ')}`, '-metadata', 'copyright=The Cross Community Network CIC', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, reel);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.5', '-i', reel, '-frames:v', '1', '-q:v', '3', cover]);
  if (!UPLOAD) { made++; continue; }
  const stamp = FROM.slice(5).replace('-', '');
  const video = await store(`fwr${stamp}${ad.id}reel`, reel, 'video/mp4'), coverUrl = await store(`fwr${stamp}${ad.id}cover`, cover, 'image/jpeg');
  const note = `Voice: ${voice.narrator}, an AI narrator (${voice.credit.replace(/^Voice: /, '')}). Screen recordings of our own website.`;
  const text = [`${ad.headline} | The Cross Network, Wigan`, '', ad.hook, ...ad.scenes.map(s => s.line), '', `Message us for a quote: ${link}`, note, '', tags(ad.theme)].join('\n');
  const day = new Date(Date.parse(FROM + 'T12:00:00Z') + Math.floor(idx / SLOTS.length) * 864e5).toISOString().slice(0, 10);
  const when = Date.parse(day + 'T' + SLOTS[idx % SLOTS.length] + ':00Z');
  const p = `spost/${label}-${ad.id}`;
  await q('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,0,?5) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=0, by_user=?5',
    [p, 'spost', JSON.stringify({ week: label, when, kind: 'reel', title: 'Web reel: ' + ad.hook, li: text, fb: text, ig: text, images: [], video, cover: coverUrl,
      brand: 'tccn', site: link, on: { ig: false, fb: false, yt: false, li: false, fbm: false, tt: false }, ok: false }), Date.now(), 'ugc-ads']);
  console.log('saved', p.slice(6), '|', new Date(when).toISOString().slice(0, 16).replace('T', ' '), 'UK (no platform ticked)');
  made++;
}
console.log(JSON.stringify({ label, made }));
