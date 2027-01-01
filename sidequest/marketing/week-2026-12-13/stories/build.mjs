// Builds the week's 14 AI story videos from stories.json and writes queue.json for load-week.mjs.
// 1. AI pictures (2 per scene) are made first by gen2.py into AIDIR/<story id>/<scene>-<seed>.png.
// 2. picks.json says which of the two to use per scene (default the first), e.g. {"s01":[1,2,1,1,2]}.
// 3. This script enlarges the chosen pictures into img/, renders each video with ../../story/story.js
//    (voice and narrator from ../../story/voices.json) into reels/, and writes queue.json.
// Run: AIDIR=<folder> PIPER=<piper command> NODE_PATH=$(npm root -g) node build.mjs [s01 s02 …]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STORY = path.join(HERE, '..', '..', 'story');
const AIDIR = process.env.AIDIR;
if (!AIDIR) { console.error('Set AIDIR to the folder of AI pictures.'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(path.join(HERE, 'stories.json'), 'utf8'));
const picksFile = path.join(HERE, 'picks.json');
const picks = fs.existsSync(picksFile) ? JSON.parse(fs.readFileSync(picksFile, 'utf8')) : {};
const voices = JSON.parse(fs.readFileSync(path.join(STORY, 'voices.json'), 'utf8')).voices;
const only = new Set(process.argv.slice(2));

// Times in UK time (GMT in December): two story videos a day. Sunday's 07:45 slot had already gone out.
const SLOT = {
  s01: '2026-12-13T17:15', s02: '2026-12-13T21:00', s03: '2026-12-14T07:45', s04: '2026-12-14T17:15',
  s05: '2026-12-15T07:45', s06: '2026-12-15T17:15', s07: '2026-12-16T07:45', s08: '2026-12-16T17:15',
  s09: '2026-12-17T07:45', s10: '2026-12-17T17:15', s11: '2026-12-18T07:45', s12: '2026-12-18T17:15',
  s13: '2026-12-19T07:45', s14: '2026-12-19T17:15',
};
const TAGS = {
  hist: '#MagpyeMap #LocalHistory #Lancashire #HistoryLovers #AIart',
  her: '#MagpyeMap #Heritage #HiddenGems #NorthWestEngland #AIart',
  walk: '#MagpyeMap #Wigan #WalksNearMe #LocalHistory #AIart',
  folk: '#MagpyeMap #Folklore #GhostStories #BritishFolklore #AIart',
  anc: '#MagpyeMap #AncientBritain #Archaeology #Lancashire #AIart',
  canal: '#MagpyeMap #Wigan #Canals #IndustrialHeritage #AIart',
};
const SITE = 'https://themagpyemap.co.uk', FILE = SITE + '/api/file/fw1213';
const AI_NOTE = 'AI content: the pictures in this video are AI-made scenes, not real photos. The facts come from the map.';

for (const d of ['img', 'reels']) fs.mkdirSync(path.join(HERE, d), { recursive: true });
const queue = fs.existsSync(path.join(HERE, 'queue.json')) ? JSON.parse(fs.readFileSync(path.join(HERE, 'queue.json'), 'utf8')) : [];
for (const st of spec.stories) {
  if (only.size && !only.has(st.id)) continue;
  const v = voices.find(x => x.n === st.voice);
  const scenes = st.scenes.map((sc, i) => {
    const seed = (picks[st.id] || [])[i] || 1;
    const src = path.join(AIDIR, st.id, `${i + 1}-${seed}.png`), out = path.join(HERE, 'img', `${st.id}-${i + 1}.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=1080:1620:flags=lanczos', '-q:v', '3', out]);
    return { img: path.relative(HERE, out), line: sc.line, ...(sc.say ? { say: sc.say } : {}) };
  });
  const specFile = path.join(HERE, `${st.id}.json`);
  fs.writeFileSync(specFile, JSON.stringify({ headline: st.headline, ai: true, endH: 'Find it on the map.', voice: st.voice,
    endVo: "Find it on the Magpye Map. It's free.", scenes }, null, 1));
  const mp4 = path.join(HERE, 'reels', `${st.id}.mp4`);
  console.log(execFileSync('node', [path.join(STORY, 'story.js'), specFile, mp4], { encoding: 'utf8' }).trim().split('\n')[0]);
  fs.unlinkSync(specFile);
  const told = `Told by ${v.narrator}, one of the Magpye Map's AI narrators. Researched by The Magpye Map team from the map's place pages.`;
  const story = st.scenes.map(s => s.line).join(' ');
  const link = `${SITE}/places/${st.page}/?s=${st.id}`;
  const when = Date.parse(SLOT[st.id] + ':00Z');
  const item = {
    id: st.id, kind: 'reel', when, title: st.headline,
    video: FILE + st.id + 'reel', cover: FILE + st.id + 'cover',
    ig: `${st.headline} 🎧\n\n${story}\n\n${told}\n${AI_NOTE}\n\nFollow for more stories like this. The map is FREE: link in bio.\n${v.credit}\n\n${TAGS[st.tags]}`,
    fb: `${st.headline} 🎧\n\n${story}\n\n${told}\n${AI_NOTE}\n\nFollow for more stories like this. The map is FREE:\n${link}\n${v.credit}\n\n${TAGS[st.tags]}`,
    yt: { title: `${st.headline} #Shorts`, desc: `${story}\n\n${told}\n${AI_NOTE}\n\nThe Magpye Map is free: ${link}\n${v.credit}`, tags: ['Magpye Map', 'history', 'Lancashire', 'heritage'] },
  };
  const k = queue.findIndex(x => x.id === st.id);
  if (k >= 0) queue[k] = item; else queue.push(item);
}
queue.sort((a, b) => a.when - b.when);
fs.writeFileSync(path.join(HERE, 'queue.json'), JSON.stringify(queue, null, 1) + '\n');
console.log('queue.json:', queue.length, 'story videos');
