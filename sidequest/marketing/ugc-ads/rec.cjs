// Records the phone-style screen clips used by build.mjs (run with the built sites served: tccn on :8781, sidequest on :8782).
// Records phone-style screen clips of the real TCCN and Magpye pages (local builds), hiding prices (Steve: no prices).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const T = 'http://127.0.0.1:8781', M = 'http://127.0.0.1:8782', OUT = path.join(__dirname, 'clips');
// [name, url, steps]: each step is ['to', selectorOrY, ms] smooth scroll, ['wait', ms], ['click', sel]
const CLIPS = [ // [name, url, start-at heading (or null), steps]
  ['web-hero', T + '/web-design/', null, [['wait', 1500], ['to', '+430', 4500], ['wait', 2500]]],
  ['web-build1', T + '/web-design/', 'We start with a conversation', [['wait', 1500], ['to', '+520', 5000], ['wait', 2000]]],
  ['web-build2', T + '/web-design/', 'Mobile-first & accessible', [['wait', 1500], ['to', '+520', 5000], ['wait', 2000]]],
  ['web-care', T + '/web-design/', 'Hosting, care & updates', [['wait', 5000], ['to', '+160', 3000], ['wait', 1000]]],
  ['web-found', T + '/web-design/', 'A website, a drone shot', [['wait', 1500], ['to', '+420', 5500], ['wait', 1800]]],
  ['web-steps', T + '/web-design/', 'From first chat to launch', [['wait', 1500], ['to', '+700', 6000], ['wait', 1500]]],
  ['web-cic', T + '/web-design/', 'Your website helps fund local projects', [['wait', 1500], ['to', '+400', 5000], ['wait', 2000]]],
  ['web-example', T + '/web-design/', 'See an example online shop', [['wait', 1500], ['to', '+380', 5000], ['wait', 2000]]],
  ['web-form', T + '/web-design/', 'Tell us about your website', [['wait', 1500], ['to', '+420', 5000], ['wait', 2000]]],
  ['web-shops', T + '/web-design/', 'Starter online shop', [['wait', 1500], ['to', '+600', 6000], ['wait', 1500]]],
  ['web-social', T + '/web-design/', 'Automated Publishing', [['wait', 1500], ['to', '+500', 5500], ['wait', 1500]]],
  ['qa-web', T + '/questions/', 'Do you build websites in Wigan', [['wait', 1500], ['to', '+600', 6000], ['wait', 1500]]],
  ['home', T + '/', null, [['wait', 1800], ['to', '+900', 6000], ['wait', 1200]]],
  ['start', T + '/get-started/', null, [['wait', 1500], ['to', '+600', 5500], ['wait', 1500]]],
  ['menu', T + '/web-design/', null, [['wait', 1500], ['click', '.menu-b'], ['wait', 5000]]],
  ['magpye-place', M + '/places/haigh-hall/', null, [['wait', 1500], ['to', '+700', 6000], ['wait', 1500]]],
  ['magpye-home', M + '/stories/', null, [['wait', 1500], ['to', '+900', 6000], ['wait', 1500]]],
];
const HIDE = `(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const hit=[];while(w.nextNode()){if(/£\\s?\\d/.test(w.currentNode.nodeValue))hit.push(w.currentNode.parentElement)}
 hit.forEach(e=>{let el=e;for(let i=0;i<3&&el.parentElement&&el.parentElement.textContent.length<90;i++)el=el.parentElement;el.style.visibility='hidden'});
 document.querySelectorAll('[class*="cookie"],[id*="cookie"],[class*="consent"],#netsw,.netsw,[class*="switch"]').forEach(e=>e.style.display='none')})()`;
const FPS = 30, cp = require('child_process');
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
(async () => {
  const br = await chromium.launch(), only = process.argv.slice(2);
  for (const [name, url, jump, steps] of CLIPS) {
    if (only.length && !only.includes(name)) continue;
    const ctx = await br.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('tccn_join_seen', '1'); localStorage.setItem('mm_consent', 'no'); } catch (e) {} });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' }).catch(e => console.log(name, 'goto', e.message));
    await p.waitForTimeout(800); await p.evaluate(HIDE).catch(() => {});
    if (jump) { let ok = false; for (let k = 0; k < 3; k++) { ok = await p.evaluate(t => { const els = [...document.querySelectorAll('h1,h2,h3,h4,summary,strong')];
        const el = els.find(e => e.textContent.trim().startsWith(t)) || els.find(e => e.textContent.includes(t)); if (!el) return false;
        scrollTo(0, el.getBoundingClientRect().top + scrollY - 110); return true; }, jump); await p.waitForTimeout(500); }
      if (!ok) console.log(name, 'START NOT FOUND:', jump); await p.evaluate(HIDE).catch(() => {}); }
    await p.waitForTimeout(1200);
    const dir = path.join(OUT, name + '-f'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    let n = 0; const shot = async () => p.screenshot({ path: path.join(dir, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
    const dup = k => { const last = path.join(dir, String(n - 1).padStart(5, '0') + '.jpg'); for (let i = 0; i < k; i++) fs.copyFileSync(last, path.join(dir, String(n++).padStart(5, '0') + '.jpg')); };
    await shot();
    for (const [k, a, ms] of steps) {
      if (k === 'wait') { const m = Math.round(a / 100); for (let i = 0; i < m; i++) { await p.waitForTimeout(60); await shot(); dup(2); } continue; }
      if (k === 'click') { const el = await p.$(a); if (el) { await el.click().catch(() => {}); for (let i = 0; i < 12; i++) { await p.waitForTimeout(33); await shot(); } } else console.log(name, 'no menu button'); continue; }
      const [s0, y] = await p.evaluate(a => { const H = document.documentElement.scrollHeight - innerHeight;
        let y; if (typeof a === 'number') y = a * H; else if (a[0] === '+') y = scrollY + +a.slice(1);
        else { const el = [...document.querySelectorAll('h1,h2,h3,h4,summary,strong,b,p')].find(e => e.textContent.includes(a)); y = el ? el.getBoundingClientRect().top + scrollY - 90 : scrollY; }
        return [scrollY, Math.max(0, Math.min(H, y))]; }, a);
      const f = Math.round(ms / 1000 * FPS);
      for (let i = 1; i <= f; i++) { await p.evaluate(v => scrollTo(0, v), s0 + (y - s0) * ease(i / f)); await shot(); }
      await p.evaluate(HIDE).catch(() => {});
    }
    await ctx.close();
    cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(OUT, name + '.mp4')]);
    fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(path.join(OUT, name + '.seek.webm'), { force: true });
    console.log('clip', name, (n / FPS).toFixed(1) + 's');
  }
  await br.close();
})();
