// Renders every slide to png/<post>-<sq|vt>-<n>.png and makes a 9:16 MP4 per TikTok post.
// Run: node sidequest/marketing/week-2026-12-07/build.js
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { POSTS } = require('./posts.js');
const SECS = 3; // seconds each slide shows in the video
(async () => {
  const out = path.join(__dirname, 'png'), vid = path.join(__dirname, 'video');
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(vid, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2300, height: 2000 } });
  await p.goto('file://' + path.join(__dirname, 'cards.html')); await p.evaluate(() => document.fonts.ready);
  for (const el of await p.$$('.c')) await el.screenshot({ path: path.join(out, (await el.getAttribute('data-id')) + '.png') });
  await b.close();
  for (const post of POSTS.filter(x => x.tt)) {
    const n = post.slides.length, list = path.join(vid, post.id + '.txt');
    const lines = [];
    for (let i = 1; i <= n; i++) lines.push(`file '${path.join(out, `${post.id}-vt-${i}.png`)}'`, `duration ${i === 1 ? SECS + 1 : SECS}`);
    lines.push(`file '${path.join(out, `${post.id}-vt-${n}.png`)}'`);
    fs.writeFileSync(list, lines.join('\n'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
      '-shortest', '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-c:a', 'aac', '-movflags', '+faststart', path.join(vid, post.id + '.mp4')]);
    fs.unlinkSync(list);
  }
  process.stdout.write('done\n');
})();
