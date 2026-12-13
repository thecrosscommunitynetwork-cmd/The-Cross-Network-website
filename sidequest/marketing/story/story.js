// Renders a story video (9:16, 30 fps, with a soft music bed made here, no licensing needed).
// Run: NODE_PATH=$(npm root -g) node story.js <story.json> <out.mp4>
// story.json: { headline, ai: true|false, endH, scenes: [{ img, line, pan? }] }  (img paths relative to story.json)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync, spawn } = require('child_process');
const [spec, outFile] = process.argv.slice(2);
if (!spec || !outFile) { console.error('Usage: node story.js <story.json> <out.mp4>'); process.exit(1); }
const FPS = 30;
function music(secs, file) { // the same calm pad as the weekly Reels, a little darker
  const ch = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94]];
  const f = k => `(${ch.map((c, i) => `${c[k]}*eq(mod(floor(t/4),4),${i})`).join('+')})`;
  const env = '(0.5-0.5*cos(2*PI*mod(t,4)/4))';
  const expr = `0.09*${env}*(sin(2*PI*${f(0)}*t)+0.8*sin(2*PI*${f(1)}*t)+0.7*sin(2*PI*${f(2)}*t)+0.3*sin(PI*${f(0)}*t))`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=${secs}`,
    '-af', `lowpass=f=1400,aecho=0.8:0.7:160|320:0.3|0.2,afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, secs - 2)}:d=2`, '-c:a', 'aac', '-b:a', '160k', file]);
}
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  const S = JSON.parse(fs.readFileSync(spec, 'utf8')), base = path.dirname(path.resolve(spec));
  S.scenes = S.scenes.map(sc => ({ ...sc, img: 'file://' + path.resolve(base, sc.img) }));
  await pg.addInitScript(s => { window.SPEC = s; }, S);
  await pg.goto('file://' + path.join(__dirname, 'story.html'));
  await pg.waitForFunction(() => window.READY === true);
  await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  const dur = await pg.evaluate(() => window.DUR), audio = outFile.replace(/\.mp4$/, '') + '.m4a';
  music(Math.ceil(dur / 1000) + 1, audio);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio, '-shortest',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, bad) => ff.on('close', c => c === 0 ? ok() : bad(new Error('ffmpeg failed'))));
  const n = Math.ceil(dur / 1000 * FPS);
  for (let i = 0; i < n; i++) {
    await pg.evaluate(t => window.setT(t), i * 1000 / FPS);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; fs.unlinkSync(audio);
  await pg.evaluate(t => window.setT(t), 2200);
  await pg.screenshot({ path: outFile.replace(/\.mp4$/, '-cover.jpg'), type: 'jpeg', quality: 92 });
  await br.close();
  console.log(outFile, (dur / 1000).toFixed(1) + 's');
})();
