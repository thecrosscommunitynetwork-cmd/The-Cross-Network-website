// Renders the week's images and Reels.
//   img/<post>-<n>.jpg    4:5 picture-post slides (Facebook and Instagram)
//   img/<post>-cover.jpg  9:16 Reel cover
//   reels/<post>.mp4      animated 9:16 Reels, 30 fps, with a soft music bed made here (no licensing needed)
// Run: node sidequest/marketing/week-2026-12-06/build.js   (ONLY=p02 builds just that Reel)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync, spawn } = require('child_process');
const { POSTS } = require('./posts.js');
const FPS = 30, PAR = 3;
const img = path.join(__dirname, 'img'), out = path.join(__dirname, 'reels');
const only = process.env.ONLY;

// A calm four-chord pad (A minor, F, C, G). Each chord swells in and out, so the changes never click.
function music(secs, file) {
  const ch = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  const f = k => `(${ch.map((c, i) => `${c[k]}*eq(mod(floor(t/3),4),${i})`).join('+')})`;
  const env = '(0.5-0.5*cos(2*PI*mod(t,3)/3))';
  const expr = `0.09*${env}*(sin(2*PI*${f(0)}*t)+0.8*sin(2*PI*${f(1)}*t)+0.7*sin(2*PI*${f(2)}*t)+0.25*sin(PI*${f(0)}*t))`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=${secs}`,
    '-af', `lowpass=f=1800,aecho=0.8:0.7:120|240:0.25|0.15,afade=t=in:d=1,afade=t=out:st=${Math.max(0, secs - 1.5)}:d=1.5`,
    '-c:a', 'aac', '-b:a', '160k', file]);
}

async function renderReel(br, p) {
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto('file://' + path.join(__dirname, 'cards.html') + '?reel=' + p.id);
  await pg.evaluate(() => document.fonts.ready);
  const dur = await pg.evaluate(() => window.DUR) + 600;
  const audio = path.join(out, p.id + '.m4a');
  music(Math.ceil(dur / 1000) + 1, audio);
  // frames are piped straight into ffmpeg, so nothing is left on disk
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio, '-shortest',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', path.join(out, p.id + '.mp4')],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, bad) => ff.on('close', c => c === 0 ? ok() : bad(new Error('ffmpeg failed for ' + p.id))));
  const n = Math.ceil(dur / 1000 * FPS);
  for (let i = 0; i < n; i++) {
    await pg.evaluate(t => window.setT(t), i * 1000 / FPS);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
  fs.unlinkSync(audio);
  await pg.evaluate(t => window.setT(t), 2600);
  await pg.screenshot({ path: path.join(img, p.id + '-cover.jpg'), type: 'jpeg', quality: 92 });
  await pg.close();
  process.stdout.write(`${p.id} ${(dur / 1000).toFixed(1)}s\n`);
}

(async () => {
  fs.mkdirSync(img, { recursive: true }); fs.mkdirSync(out, { recursive: true });
  const br = await chromium.launch();
  if (!only || only === 'none') { // ONLY=none: pictures only, no Reels
    const pg = await br.newPage({ viewport: { width: 1200, height: 2000 } });
    await pg.goto('file://' + path.join(__dirname, 'cards.html')); await pg.evaluate(() => document.fonts.ready);
    for (const el of await pg.$$('.c.pt')) {
      const id = await el.getAttribute('data-id');
      await el.screenshot({ path: path.join(img, id.replace('-pt-', '-') + '.jpg'), type: 'jpeg', quality: 92 });
    }
    await pg.close();
  }
  const reels = POSTS.filter(p => p.kind === 'reel' && (!only || p.id === only));
  for (let i = 0; i < reels.length; i += PAR) await Promise.all(reels.slice(i, i + PAR).map(p => renderReel(br, p)));
  await br.close();
  process.stdout.write('done\n');
})();
