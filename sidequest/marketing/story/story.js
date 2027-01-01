// Renders a story video (9:16, 30 fps, with a soft music bed made here, no licensing needed).
// Run: NODE_PATH=$(npm root -g) node story.js <story.json> <out.mp4>   (CHECK_ONLY=1: only run the visibility check)
// story.json: { headline, ai: true|false, endH, voice?, endVo?, hook?, endQ?, endF?, style?, title?, subtitle?, scenes: [{ img, line, pan?, say? }] }  (paths relative to story.json)
// style "phone" (1 Jan 2027): a screen recording (vid) inside a phone outline on a dark TCCN background, headline above, captions below.
// style "cinematic": natural colour, very slow movement, a big carved-look title (title, or headline) with an optional
// subtitle line, one calm subtitle per scene and no word-by-word captions. Leave voice out for music only.
// hook: a short first line shown big and spoken in the first 2-3 seconds. endQ: a question for the end card (to get comments), endF: the follow line.
// voice: a Piper voice model (.onnx), or a number from voices.json ("voice": 3) to use that voice, so videos can
// sound like different people. With a number, the credit line to put in the post caption is printed at the end.
// A model path can carry a speaker after #, e.g. "en_GB-aru-medium.onnx#2". Each scene's line (or say, if the spoken text differs) is read aloud from
// 0.3 s into the scene; captions follow the voice, and the music drops underneath. Needs the piper command (PIPER=path).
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
  // a scene can be a moving AI clip (vid, any video file): it is turned into a .webm the browser can seek frame by frame
  S.scenes = S.scenes.map(sc => {
    const out = { ...sc };
    if (sc.img) out.img = 'file://' + path.resolve(base, sc.img);
    if (sc.vid) {
      const src = path.resolve(base, sc.vid), webm = src.replace(/\.[^.]+$/, '') + '.seek.webm';
      if (!fs.existsSync(webm)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-an', '-vf', 'scale=1080:-2:flags=lanczos', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-row-mt', '1', '-g', '1', '-deadline', 'good', '-cpu-used', '4', webm]);
      out.vid = 'file://' + webm;
    }
    return out;
  });
  if (S.hook) { const s0 = S.scenes[0]; S.scenes[0] = { ...s0, line: S.hook + ' ' + s0.line, say: S.hook + ' ' + (s0.say || s0.line) }; }
  const clips = []; // [{file, ms}] voice clip per scene, then the end card
  if (S.voice) {
    let model, spk = 0;
    if (typeof S.voice === 'number') {
      const v = JSON.parse(fs.readFileSync(path.join(__dirname, 'voices.json'), 'utf8')).voices.find(x => x.n === S.voice);
      if (!v) throw new Error('No voice ' + S.voice + ' in voices.json');
      model = path.join(__dirname, 'voices', v.model + '.onnx'); spk = v.speaker;
      // Ready-to-paste end of the post caption: the narrator is named but always labelled as an AI voice.
      S.credit = `Told by ${v.narrator}, one of the Magpye Map's AI narrators. Researched by The Magpye Map team from the map's place pages.\n` +
        `Follow for more stories like this. The map is FREE: themagpyemap.co.uk\n${v.credit}`;
    } else { const [m, k] = String(S.voice).split('#'); model = path.resolve(base, m); spk = +k || 0; }
    if (!fs.existsSync(model)) throw new Error('Voice model missing: ' + model + ' (run get-voices.sh)');
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vo-'));
    const say = (text, i) => { const f = path.join(tmp, i + '.wav');
      execFileSync(process.env.PIPER || 'piper', ['-m', model, '-s', String(spk), '-f', f], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return { file: f, ms: Math.round(1000 * parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString())) }; };
    S.scenes = S.scenes.map((sc, i) => { const c = say(sc.say || sc.line, i); clips.push(c); return { ...sc, vo: c.ms }; });
    if (S.hook) { const n0 = S.scenes[0].line.split(/\s+/).length, nh = S.hook.split(/\s+/).length; S.hookMs = Math.max(2200, Math.round(300 + S.scenes[0].vo * nh / n0) + 250); }
    if (S.endVo) { const c = say(S.endVo, 'end'); clips.push(c); S.endVoMs = c.ms; }
  }
  await pg.addInitScript(s => { window.SPEC = s; }, S);
  await pg.goto('file://' + path.join(__dirname, 'story.html'));
  await pg.waitForFunction(() => window.READY === true);
  await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  const dur = await pg.evaluate(() => window.DUR), audio = outFile.replace(/\.mp4$/, '') + '.m4a';
  // Check before making the video (Steve, 25 Dec 2026: "always checked before published to me"). All through the video
  // the captions, the AI label and the logo must be on top and visible, and the end screen with the web address must
  // show at the end. If anything is covered or missing, stop: no video is made.
  const probs = await pg.evaluate(async ({ ai, url }) => {
    const top = el => { if (!el) return false; const b = el.getBoundingClientRect(); if (!b.width || !b.height) return false;
      const vis = n => { for (let x = n; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (+c.opacity < 0.05 || c.visibility === 'hidden' || c.display === 'none') return false; } return true; };
      const h = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find(vis); return !!h && (h === el || el.contains(h)); }; // the first layer you can actually see
    const seen = el => el && +getComputedStyle(el).opacity > 0.9 && top(el);
    const out = [], D = window.DUR, endMs = D - 300, endEl = document.getElementById('end');
    let capOk = 0;
    for (let t = 0; t < D - 600; t += 1000) { await window.setT(t); if (endEl && +getComputedStyle(endEl).opacity > 0.05) continue; // the end screen covers the rest on purpose
      if (!seen(document.querySelector('.brand'))) out.push('logo hidden at ' + (t / 1000) + 's');
      if (ai && !seen(document.querySelector('.ai'))) out.push('AI label hidden at ' + (t / 1000) + 's');
      const cap = document.getElementById('cap'); if (cap && cap.textContent.trim()) { if (top(cap)) capOk++; else out.push('captions covered at ' + (t / 1000) + 's'); } }
    await window.setT(endMs);
    if (!seen(endEl)) out.push('end screen not visible');
    if (!endEl || !endEl.textContent.includes(url)) out.push('end screen has no ' + url);
    if (!document.querySelector('.sub') && !capOk) out.push('no captions shown at all');
    await window.setT(0); return [...new Set(out)].slice(0, 12);
  }, { ai: !!(S.ai || S.aiText), url: S.url || 'themagpyemap.co.uk' });
  if (probs.length) { console.error('Video check FAILED, no video made:\n- ' + probs.join('\n- ')); await br.close(); process.exit(2); }
  console.log('Video check passed: captions, AI label, logo and end screen all visible.');
  if (process.env.CHECK_ONLY) { await br.close(); process.exit(0); }
  music(Math.ceil(dur / 1000) + 1, audio);
  if (clips.length) { // lay each voice clip at its scene's start (+0.3 s), music lowered underneath
    const starts = []; let at = 0;
    S.scenes.forEach(sc => { starts.push(at + 300); at += Math.max(4200, sc.vo + 1500); });
    if (S.endVo) starts.push(at + 500);
    const mixed = audio.replace(/\.m4a$/, '-vo.m4a'), ins = clips.flatMap(c => ['-i', c.file]);
    const fl = clips.map((c, i) => `[${i + 1}:a]aresample=44100,adelay=${starts[i]}|${starts[i]}[v${i}]`).join(';');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', audio, ...ins, '-filter_complex',
      `[0:a]volume=0.45[m];${fl};[m]${clips.map((c, i) => `[v${i}]`).join('')}amix=inputs=${clips.length + 1}:duration=first:normalize=0,alimiter=limit=0.89[o]`,
      '-map', '[o]', '-c:a', 'aac', '-b:a', '160k', mixed]);
    fs.renameSync(mixed, audio);
  }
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
  console.log(outFile, (dur / 1000).toFixed(1) + 's' + (S.credit ? '\n' + S.credit : ''));
})();
