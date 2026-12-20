// Builds the daily TCCN services videos from ads.json: one Reel a day at 17:30 UK time, posted to the TCCN
// Instagram and Facebook Page (and YouTube Shorts once connected) after staff press Approve in the admin panel.
// 1. Copies the TCCN photos it needs from tccn/site/dist/img into img/ (as jpg); screenshots of the TCCN site are already in img/.
// 2. Renders each video with ../story/story.js (real photos, an AI voice that is labelled as one) into reels/.
// 3. Uploads the videos and covers to the site's file store (same as the weekly posts) and writes
//    ../week-<Sunday>/tccn/queue.json for each week, ready for: node load-week.mjs week-<Sunday>/tccn
// Run: PIPER=<piper command> NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... NODE_PATH=$(npm root -g) node build.mjs [t01 …]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STORY = path.join(HERE, '..', 'story'), TCCN_IMG = path.join(HERE, '..', '..', '..', 'tccn', 'site', 'dist', 'img');
const SITE = 'https://thecrossnetwork.co.uk', FILES = 'https://themagpyemap.co.uk/api/file/';
const VOICE = 3; // Cora
const voice = JSON.parse(fs.readFileSync(path.join(STORY, 'voices.json'), 'utf8')).voices.find(v => v.n === VOICE);
const { ads } = JSON.parse(fs.readFileSync(path.join(HERE, 'ads.json'), 'utf8'));
const only = new Set(process.argv.slice(2));
// Hashtags: always the brand and Wigan, then ones for that service. Widely used tags, chosen by hand (we have no free tool
// that measures live trends); the Sunday routine swaps out any that don't bring reach.
const BASE_TAGS = ['#TheCrossNetwork', '#Wigan', '#WiganBusiness', '#SupportLocal'];
const SVC_TAGS = {
  'Drone': ['#DronePhotography', '#AerialPhotography', '#RoofInspection', '#DroneUK'],
  'Custom apparel': ['#CustomTshirts', '#ToteBags', '#CustomMerch', '#Workwear'],
  'Websites': ['#WebDesign', '#SmallBusinessUK', '#LocalSEO', '#WebsiteDesign'],
  'Media': ['#VideoProduction', '#ContentCreation', '#Photography', '#Podcasting'],
  'Heritage': ['#FamilyHistory', '#Genealogy', '#Surnames', '#ChristmasGifts'],
  'Design & branding': ['#LogoDesign', '#Branding', '#SmallBusinessUK', '#PrintDesign'],
  'Money': ['#MoneyTips', '#SavingTips', '#PersonalFinanceUK', '#FinancialEducation'],
  'All our services': ['#CommunityInterestCompany', '#SocialEnterprise', '#ShopLocal', '#NorthWestEngland'],
};
const tagsFor = svc => [...BASE_TAGS, ...(SVC_TAGS[svc] || [])].join(' ');

for (const d of ['img', 'reels']) fs.mkdirSync(path.join(HERE, d), { recursive: true });
const sunday = date => { const t = new Date(date + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - t.getUTCDay()); return t.toISOString().slice(0, 10); };
const queues = {};

for (const ad of ads) {
  const reel = path.join(HERE, 'reels', ad.id + '.mp4');
  if (!only.size || only.has(ad.id)) {
    for (const sc of ad.scenes) { // bring in the TCCN photo as a jpg if it isn't here yet
      const out = path.join(HERE, sc.img);
      if (!fs.existsSync(out)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TCCN_IMG, path.basename(sc.img, '.jpg') + '.webp'), '-q:v', '2', out]);
    }
    const spec = path.join(HERE, ad.id + '.json');
    fs.writeFileSync(spec, JSON.stringify({ headline: ad.headline, real: true, aiText: 'AI voice', brand: 'The Cross Network', url: ad.url || 'thecrossnetwork.co.uk',
      voice: VOICE, hook: ad.hook, endQ: ad.endQ, endF: 'Follow the page for more',
      endVo: ad.endVo || 'Follow the page, or visit the cross network dot co dot uk.', scenes: ad.scenes }, null, 1));
    console.log(execFileSync('node', [path.join(STORY, 'story.js'), spec, reel], { encoding: 'utf8' }).trim().split('\n')[0]);
    // put the title, description and website into the video file itself
    const tmp = reel.replace(/\.mp4$/, '-m.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', reel, '-c', 'copy', '-metadata', `title=${ad.headline} | The Cross Network`, '-metadata', 'artist=The Cross Community Network CIC',
      '-metadata', `comment=${ad.hook} ${SITE}/${ad.page ? ad.page + '/' : ''}`, '-metadata', `description=${ad.scenes.map(x => x.line).join(' ')}`, '-metadata', 'copyright=The Cross Community Network CIC', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, reel);
    fs.unlinkSync(spec);
  }
  const id = 'fwtc' + ad.date.slice(5).replace('-', '') + ad.id; // e.g. fwtc1216t01
  const body = [ad.hook, '', ...ad.scenes.map(s => s.line), ...(ad.disclose ? ['', ad.disclose] : [])].join('\n');
  const link = ad.site || `${SITE}/${ad.page ? ad.page + '/' : ''}`;
  const note = `Voice: ${voice.narrator}, an AI narrator (${voice.credit.replace(/^Voice: /, '')}). Photos and screenshots are our own.`;
  const wk = sunday(ad.date);
  (queues[wk] ||= []).push({
    id: 'tccn-' + ad.id, kind: 'reel', when: Date.parse(ad.date + 'T' + (ad.time || '17:30') + ':00Z'), title: 'TCCN: ' + ad.headline,
    video: FILES + id + 'reel', cover: FILES + id + 'cover', file: reel,
    brand: 'tccn', site: link,
    ig: `[TCCN] ${ad.headline}\n\n${body}\n\n👉 ${ad.ref ? 'Try Plum here: ' + ad.ref + '\nOur free money guide: ' + link : 'Follow the page or visit thecrossnetwork.co.uk (link in bio)'}\n${note}\n\n${tagsFor(ad.service)}`,
    fb: `${ad.headline} | The Cross Network\n\n${body}\n\n👉 ${ad.ref ? 'Try it here: ' + ad.ref + '\nOr read our free money guide: ' + link : 'Follow the page or visit ' + link}\n${note}\n\n${tagsFor(ad.service)}`,
    yt: { title: `${ad.headline} | The Cross Network, Wigan #Shorts`, desc: `${body}\n\n${ad.ref ? 'Try it here: ' + ad.ref + '\n' : ''}Website: ${link}\nThe Cross Community Network CIC, Wigan.\n${note}\n\n${tagsFor(ad.service)}`,
      tags: ['The Cross Network', 'TCCN', 'Wigan', ad.service, 'Community Interest Company', 'Wigan business'] },
  });
}
for (const [wk, q] of Object.entries(queues)) {
  const dir = path.join(HERE, '..', 'week-' + wk, 'tccn');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'queue.json'), JSON.stringify(q.map(({ file, ...x }) => x), null, 1) + '\n');
  console.log('week-' + wk + '/tccn/queue.json:', q.length, 'videos');
}
