// Builds the public website for the Magpye Map into sidequest/site/dist, ready for Cloudflare Pages.
//
//   node sidequest/site/build.mjs                       (uses SITE_URL below)
//   SITE_URL=https://www.example.org node sidequest/site/build.mjs
//
// What it adds around the app (sidequest/map.html):
// - search and social tags, structured data (schema.org JSON-LD) and a canonical address
// - plain HTML pages for every place, the heritage stories, questions and answers, and the
//   privacy policy, so search engines and AI assistants can read them without running the app
// - robots.txt, sitemap.xml, llms.txt, a web app manifest and icons, security headers and a 404 page
// - the font served from this site instead of Google Fonts, so visitors' details aren't sent to Google
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildKb, summaryChunk } from './chat-kb.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(HERE, 'dist');
const SITE = (process.env.SITE_URL || 'https://themagpyemap.co.uk').replace(/\/$/, '');
const ORG = 'The Cross Community Network CIC';
const NAME = 'The Magpye Map';
const TAGLINE = 'A free map of hidden places, history and folklore';
const DESC = 'A free interactive heritage map. Started in Wigan, now growing across the UK: hidden places, history, folklore, old photos and quests.';
// Search engines show about 70 to 160 characters of a description: trim long ones at a word, pad very short ones.
const DESC_MIN = 70, DESC_MAX = 160;
function fitDesc(d) {
  let s = String(d || '').replace(/\s+/g, ' ').trim();
  if (s.length > DESC_MAX) {
    const cut = s.slice(0, DESC_MAX - 1), stop = cut.lastIndexOf('. ');
    s = stop >= DESC_MIN ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.(–-]+$/, '') + '…';
  }
  if (s.length < DESC_MIN) s = (s + ' Free to explore, with its history and how to visit.').slice(0, DESC_MAX);
  return s;
}
const TODAY = new Date().toISOString().slice(0, 10);

const app = fs.readFileSync(path.join(ROOT, 'map.html'), 'utf8');
// the website AI helper's chat box (chat/chat.js + chat.css, shared with thecrossnetwork.co.uk); the version makes browsers fetch updates
const CHAT_JS = fs.readFileSync(path.join(HERE, 'chat', 'chat.js'), 'utf8'), CHAT_CSS = fs.readFileSync(path.join(HERE, 'chat', 'chat.css'), 'utf8');
const CHAT_VER = (await import('node:crypto')).createHash('sha256').update(CHAT_JS + CHAT_CSS).digest('hex').slice(0, 10);
const CHAT_TAG = fab => `<script src="/chat.js?v=${CHAT_VER}" data-site="magpye" data-api="/api"${fab ? '' : ' data-fab="0"'} defer></script>`;
const a = app.indexOf('const QUEST=['), b = app.indexOf('\nconst ', app.indexOf('const DEF='));
const data = {};
vm.runInNewContext(app.slice(a, b) + '\n;this.EMAIL=CONTACT_EMAIL;this.QUEST=QUEST;this.POIS=POIS;this.STORIES=STORIES;this.DEF=DEF;this.LOCK_DEF=LOCK_DEF;this.COLS=COLS;this.COL_OF=COL_OF;', data);
const { QUEST, POIS, STORIES, DEF, COLS, COL_OF } = data;
const colsOf = p => p.col || COL_OF[p.id] || [];
const COL_SLUG = { fh: 'forgotten-heritage', ff: 'forgotten-frontlines', ab: 'ancient-britain', fl: 'folklore-and-legends', lp: 'lost-and-disappearing-places' };
// history and folklore for each place, written in our own words (sidequest/lore.json): served to the app as
// /lore.json and written into each place page so it can be read without the app
// articles from the archives, reworded with credit (sidequest/articles.json)
const ARTICLES = JSON.parse(fs.readFileSync(path.join(ROOT, 'articles.json'), 'utf8'));
const LORE = JSON.parse(fs.readFileSync(path.join(ROOT, 'lore.json'), 'utf8'));
const loreOf = p => { const l = Object.prototype.hasOwnProperty.call(LORE, p.id) ? LORE[p.id] : null; if (!l) return null; const arr = x => Array.isArray(x) ? x.filter(t => typeof t === 'string' && t.trim()) : []; return { h: arr(l.h), f: arr(l.f), w: typeof l.w === 'string' ? l.w : '' }; };
const loreHtml = p => { const l = loreOf(p); if (!l) return '';
  return (l.h.length ? `<h2>History</h2>${l.h.map(t => `<p>${esc(t)}</p>`).join('')}` : '') +
    (l.f.length ? `<h2>Folklore and legend</h2>${l.f.map(t => `<p>${esc(t)}</p>`).join('')}<p class="meta">Legends are stories handed down over the years. They are part of a place’s character, not proven history.</p>` : '') +
    (l.w ? `<p class="meta">Further reading: <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(l.w.replace(/ /g, '_'))}">${esc(l.w)} on Wikipedia</a></p>` : ''); };
const COMMONS = JSON.parse(app.slice(app.indexOf('/*COMMONS*/') + 11, app.indexOf('/*ENDCOMMONS*/')));
const EMAIL = process.env.CONTACT_EMAIL || data.EMAIL;
// members-only layers (camping, hidden gems) stay in the app, not on the public site
const PLACES = QUEST.concat(POIS).filter(p => !['camp', 'gems'].includes(p.cat));
const CAT = { quest: 'Quest site', heritage: 'Heritage', nature: 'Parks and nature', museum: 'Museum', community: 'Suggested by locals', memorial: 'Memorial', mining: 'Mining heritage', art: 'Public art', views: 'Views and hills', camp: 'Camping', gems: 'Hidden gem' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = p => String(p.name || p.id).toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const md = t => mdRaw(t).replace(/\{email\}|\[add email address\]/g, `<a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a>`).replace(/\{contact\}/g, '<a href="/#contact">send us a message</a>');
const mdRaw = t => String(t || '').split(/\n{2,}/).map(b => {
  b = b.trim(); if (!b) return '';
  if (b.startsWith('### ')) return '<h3>' + esc(b.slice(4)) + '</h3>';
  if (b.startsWith('## ')) return '<h2>' + esc(b.slice(3)) + '</h2>';
  if (/^- /m.test(b)) return '<ul>' + b.split('\n').map(l => '<li>' + esc(l.replace(/^- /, '')) + '</li>').join('') + '</ul>';
  return '<p>' + esc(b).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p>';
}).join('\n');

const FAQ = [
  ['What is the Magpye Map?', `The Magpye Map is a free interactive map of Wigan’s heritage, made by ${ORG}. It shows quest sites, historic places, museums, parks and nature reserves in and around Wigan, with the stories behind them.`],
  ['Is the Magpye Map free?', 'Yes. The map, the heritage stories and collecting points are free for everyone. Only businesses pay, if they choose to be listed.'],
  ['How do I collect points?', 'Open the map and walk to a red quest pin. When you are within 80 metres, tap the pin and press Collect. You can also earn points by sharing approved photos or doing partner jobs.'],
  ['Can I share an old photo of Wigan?', 'Yes. Press “Share a photo or memory”, add the photo and the story behind it, and send it. A person checks every post before it appears, and only your first name is shown.'],
  ['Why are people from Wigan called pie eaters?', 'The popular story goes back to the 1926 General Strike: Wigan’s coal miners are said to have gone back to work before miners in the towns around them, so they had to “eat humble pie”. It’s a story told locally rather than a proven fact. Wigan has taken the name to heart, and it is home to the yearly World Pie Eating Championship, usually held at Harry’s Bar on Wallgate. Source: Wikipedia, Wigan.'],
  ['Why does Wigan have a pier?', 'Wigan Pier was a coal tippler on the Leeds and Liverpool Canal, where wagons tipped coal into barges. Music-hall comedians joked about Wigan’s “seaside pier”, and George Orwell’s 1937 book The Road to Wigan Pier made the name famous.'],
  ['How do I list my business on the map?', 'Choose More, then Add your business. Send your logo, website and a short description. We check it and email an invoice for £10 a month or £100 a year, and your logo goes live on the map once it is paid.'],
  ['Who runs the Magpye Map?', `${ORG}, a community interest company registered with the Information Commissioner’s Office.`],
  ['Are the map locations exact?', 'Most pins are checked against official records or open data, and each place page says when. Some places are marked “Location not confirmed” or “Location approximate”: their pins may not be in the exact spot. Always check a place on a map, and check access and opening times, before you travel. The Magpye Map accepts no responsibility for anyone who travels without checking first. If a pin is wrong, please tell us.'],
  ['How do I contact the Magpye Map?', 'Use the Message us form in the app (More, then Message us). You can ask a question, flag a post, place or business, or report a problem with a screenshot. We aim to reply within five working days.'],
  ['How is my data used?', 'We use what you send to run and improve the app. Emails are never shown publicly, and marketing emails are only sent if you tick the box to agree. Read the privacy policy for full details.'],
];

const FONT_CSS = `@font-face{font-family:'Plus Jakarta Sans';src:url('/fonts/PlusJakartaSans.woff2') format('woff2'),url('/fonts/PlusJakartaSans.ttf') format('truetype');font-weight:200 800;font-display:swap}`;
// story, legend and archive pages: a full-width picture behind the title with a dark fade so the words stay
// readable, then a warm reading panel, tag chips and picture cards
// read the page aloud with the device's own voice (Web Speech API: free, nothing sent to other sites)
const LISTEN_JS = `(()=>{const S=window.speechSynthesis,h=document.querySelector('.hero .in');if(!S||!window.SpeechSynthesisUtterance||!h)return;
const bar=document.createElement('div');bar.className='listen';bar.setAttribute('role','group');bar.setAttribute('aria-label','Read this page aloud');
bar.innerHTML='<button type="button" class="go" aria-pressed="false" aria-label="Listen to this page" title="Listen">🔊</button><button type="button" class="stop" hidden aria-label="Stop reading" title="Stop">⏹</button><button type="button" class="spd" aria-label="Reading speed: normal" title="Speed">🚶</button><span class="st" aria-live="polite"></span>';
h.prepend(bar);const go=bar.querySelector('.go'),stop=bar.querySelector('.stop'),spd=bar.querySelector('.spd'),st=bar.querySelector('.st');
const SP=[[1,'🚶','normal'],[.8,'🐢','slower'],[1.2,'🐇','faster']];let si=0;const sp={get value(){return SP[si][0]}};
spd.addEventListener('click',()=>{si=(si+1)%SP.length;spd.textContent=SP[si][1];spd.setAttribute('aria-label','Reading speed: '+SP[si][2])});
const els=()=>[...document.querySelectorAll(document.querySelector('.read p')?'.hero h1,.read p,.read h2,.lock,.wrap h2,.tile .in':'.hero h1,.hero .sub,.lock,.wrap h2,.tile .in')].filter(e=>e.innerText.trim());
let q=[],i=0,state='idle',cur=null;
const voice=()=>{const v=S.getVoices();return v.find(x=>/en-GB/i.test(x.lang)&&/female|natural|google|serena|kate|libby|sonia/i.test(x.name))||v.find(x=>/en-GB/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))};
const mark=e=>{document.querySelectorAll('.reading').forEach(x=>x.classList.remove('reading'));if(e&&!e.closest('.hero')){e.classList.add('reading');e.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}};
const chunks=e=>(e.innerText.replace(/\\s+/g,' ').trim().match(/[^.!?]+[.!?]*["”’)]*\\s*/g)||[]).map(t=>({t:t.trim(),e})).filter(x=>x.t);
const next=()=>{if(state!=='playing')return;if(i>=q.length){done();return}const c=q[i++];mark(c.e);const u=new SpeechSynthesisUtterance(c.t);const v=voice();if(v)u.voice=v;u.lang=(v&&v.lang)||'en-GB';u.rate=+sp.value;u.onend=next;u.onerror=()=>{if(state==='playing')next()};cur=u;S.speak(u)};
const LB={'🔊':'Listen to this page','⏸':'Pause','▶':'Carry on'};
const set=(s,label,msg)=>{state=s;go.textContent=label;go.setAttribute('aria-label',LB[label]);go.setAttribute('aria-pressed',s==='playing'?'true':'false');go.classList.toggle('on',s!=='idle');stop.hidden=s==='idle';st.textContent=msg||''};
const done=()=>{S.cancel();mark(null);set('idle','🔊','Finished');i=0};
go.addEventListener('click',()=>{if(state==='idle'){q=els().flatMap(chunks);i=0;S.cancel();set('playing','⏸','Reading');next()}else if(state==='playing'){S.pause();set('paused','▶','Paused')}else{S.resume();set('playing','⏸','Reading');if(!S.speaking)next()}});
stop.addEventListener('click',()=>{done();st.textContent='Stopped'});
addEventListener('pagehide',()=>S.cancel());})();`;
const STORY_CSS = `
body.tale{--paper:light-dark(#fbf7ef,#16130f);--ink2:light-dark(#2b2118,#f1e9dc);--rule:light-dark(#e7dcc8,#3a3128);--gold:light-dark(#8a5a12,#e2b25c);background:var(--paper)}
body.tale main{max-width:none;padding:0}body.tale nav.crumbs{max-width:760px;margin:14px auto 0;padding:0 20px}
.hero{position:relative;min-height:min(70vh,620px);display:flex;align-items:flex-end;color:#fff;background:#1d1812 center/cover no-repeat;margin-top:10px;isolation:isolate}
.hero::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(15,11,7,.25) 0%,rgba(15,11,7,.55) 45%,rgba(15,11,7,.92) 100%)}
.hero .in{max-width:860px;margin:0 auto;padding:120px 22px 34px;width:100%}
.hero h1{color:#fff;font-family:Georgia,'Iowan Old Style','Palatino Linotype',serif;font-weight:700;font-size:clamp(34px,6.4vw,62px);letter-spacing:-.01em;margin:10px 0 12px;text-shadow:0 2px 18px rgba(0,0,0,.55)}
.hero .kick{font-size:13px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;color:#f3d9a4}
.hero .sub{font-size:clamp(17px,2.2vw,21px);line-height:1.5;max-width:640px;color:#f6efe4;text-shadow:0 1px 10px rgba(0,0,0,.6);margin:0}
.hero .tags{margin-top:16px}.hero .tags a{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.35);backdrop-filter:blur(4px)}
.credit{max-width:860px;margin:6px auto 0;padding:0 22px;font-size:13px;color:var(--mut)}.credit.ai b{color:var(--acc)}
.read{max-width:700px;margin:0 auto;padding:30px 22px 10px;color:var(--ink2);font-family:Georgia,'Iowan Old Style','Palatino Linotype',serif;font-size:20px;line-height:1.78}
.read p{margin:0 0 1.15em}.read>p:first-of-type::first-letter{float:left;font-size:4.1em;line-height:.82;margin:.06em .1em 0 0;color:var(--acc);font-weight:700}
.read h2{font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:22px;margin:34px 0 10px;color:var(--ink)}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.tags a{font:700 13px/1 'Plus Jakarta Sans',system-ui,sans-serif;padding:8px 12px;border-radius:999px;border:1px solid var(--rule);color:var(--gold);text-decoration:none;background:light-dark(#fff,#1e1a15)}
.tags a::before{content:"#";opacity:.6;margin-right:1px}.tags a:hover{border-color:var(--acc)}
.wrap{max-width:1100px;margin:0 auto;padding:10px 20px 30px}.wrap h2{font-family:Georgia,serif;font-size:28px;margin:36px 0 14px;border-bottom:2px solid var(--rule);padding-bottom:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px}
.tile{position:relative;display:flex;align-items:flex-end;min-height:300px;border-radius:18px;overflow:hidden;color:#fff;text-decoration:none;background:#2a2219 center/cover no-repeat;box-shadow:0 10px 30px -14px rgba(0,0,0,.5);transition:transform .25s ease,box-shadow .25s ease;isolation:isolate}
.tile::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(12,9,6,.05) 20%,rgba(12,9,6,.88) 100%)}
.tile:hover,.tile:focus-visible{transform:translateY(-4px);box-shadow:0 18px 36px -14px rgba(0,0,0,.6)}
.tile .in{padding:18px 18px 16px}.tile b{display:block;font-family:Georgia,serif;font-size:22px;line-height:1.2;text-shadow:0 1px 10px rgba(0,0,0,.6)}
.tile small{display:block;margin-top:6px;font-size:14px;line-height:1.45;color:#efe6d8}.tile em{font-style:normal;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#f3d9a4;font-weight:800}
.tile .ai{position:absolute;top:10px;right:10px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 system-ui;padding:5px 8px;border-radius:999px}
.lock{max-width:700px;width:calc(100% - 32px);margin:10px auto 24px;padding:18px 22px;border:1px solid var(--rule);border-radius:16px;background:light-dark(#fff,#1e1a15);font-size:17px}
.more{max-width:1100px;margin:0 auto;padding:0 20px 40px}
.listen{display:flex;align-items:center;gap:12px;margin:0 0 16px}
.hero .in{position:relative}.hero .in>.listen{position:absolute;top:26px;left:22px;margin:0}
.listen button{font-size:34px;line-height:1;width:72px;height:72px;border-radius:50%;border:3px solid #fff;background:#fff;color:#1d1812;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 18px rgba(0,0,0,.35);padding:0}
.listen button.stop,.listen button.spd{width:56px;height:56px;font-size:26px;background:rgba(0,0,0,.45);color:#fff;border-color:rgba(255,255,255,.7)}
.listen button.go.on{background:#f3d9a4;animation:lpulse 1.6s ease-in-out infinite}@keyframes lpulse{50%{box-shadow:0 0 0 12px rgba(243,217,164,.25)}}
.listen button[hidden]{display:none}.listen button:focus-visible{outline:4px solid #f3d9a4;outline-offset:4px}.listen .st{position:absolute;left:-9999px}
@media (prefers-reduced-motion:reduce){.listen button.go.on{animation:none}}
.reading{background:light-dark(#fff2c7,#3d3215);border-radius:6px;box-shadow:0 0 0 6px light-dark(#fff2c7,#3d3215)}
@media (prefers-reduced-motion:reduce){.tile{transition:none}.tile:hover{transform:none}}
@media (max-width:640px){.hero .in>.listen{top:8px}.hero::before{background:linear-gradient(180deg,rgba(15,11,7,.2) 0%,rgba(15,11,7,.72) 38%,rgba(15,11,7,.96) 100%)}.hero .in{padding-top:90px}.read{font-size:19px}}
`;
// Web pages (not the map app): the font is fetched early (preload in head()) and only used if it arrives in time, so the
// words never re-wrap and push the page down after it has drawn (speed test, 31 Dec 2026: the story header jumped).
// A first visit on a slow phone may show the phone's own font; the next page uses ours from the cache.
const SHELL_CSS = `${FONT_CSS.replace('font-display:swap', 'font-display:optional')}
:root{color-scheme:light dark;--bg:light-dark(#fff,#111416);--ink:light-dark(#14181a,#eef0ee);--mut:light-dark(#545b5f,#a9b0b2);--line:light-dark(#e4e6e2,#2a3033);--acc:#b3261e;--sf:light-dark(#f4f5f3,#1a1f21)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 'Plus Jakarta Sans',system-ui,sans-serif}
a{color:var(--acc)}header,main,footer{max-width:760px;margin:auto;padding:0 20px}
header{display:flex;align-items:center;gap:10px;padding-top:18px;padding-bottom:18px;border-bottom:1px solid var(--line);max-width:none}
header a{color:var(--ink);text-decoration:none;font-weight:800;display:flex;gap:10px;align-items:center}
h1{font-size:clamp(30px,6vw,44px);line-height:1.08;margin:32px 0 8px;text-wrap:balance}h2{font-size:22px;margin:32px 0 8px}
.lede{color:var(--mut);font-size:19px}.meta{color:var(--mut);font-size:15px}
.btn{display:inline-block;background:var(--acc);color:#fff;font-weight:700;padding:12px 18px;border-radius:999px;text-decoration:none;margin:12px 0}
ul.cards{list-style:none;padding:0;display:grid;gap:12px}ul.cards li{border:1px solid var(--line);border-radius:14px;padding:14px 16px}
ul.cards a{font-weight:700;font-size:18px}nav.crumbs{font-size:15px;margin-top:20px}

.cph{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:10px 0}.cph a{position:relative;display:block}.cph img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block;background:#eee}.cph span{position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.65);color:#fff;font-size:12px;padding:1px 6px;border-radius:6px}
p.warn{background:#fff4d6;border:1px solid #e6b84c;color:#4d3800;border-radius:12px;padding:12px 14px}
table.rec{border-collapse:collapse;width:100%;margin:8px 0 12px}table.rec th,table.rec td{text-align:left;padding:6px 10px;border-bottom:1px solid var(--line);vertical-align:top}table.rec th{width:38%;font-weight:600}
footer{border-top:1px solid var(--line);margin-top:48px;padding-top:20px;padding-bottom:40px;color:var(--mut);font-size:15px}
.nlbox{margin:28px auto 0;padding:18px;border-radius:18px;background:linear-gradient(135deg,#fff4d6,#ffe0e6 55%,#e3f0ff);border:2px solid #f4c25b;color:#14181a}.nlbox h2{margin:0 0 4px;font-size:21px}.nlbox p{margin:0 0 10px}
.nlbox form{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}.nlbox label{display:grid;gap:4px;font-weight:600;font-size:15px;flex:1 1 220px}.nlbox input[type=email],.nlbox input[name=first]{font:inherit;padding:11px 12px;border:1px solid #c9c2b8;border-radius:10px;min-height:44px;background:#fff}
.nlbox .ticks{flex-basis:100%;display:grid;gap:4px;font-weight:400}.nlbox .ticks label{display:flex;gap:8px;align-items:center;font-weight:400}.nlbox button{font:inherit;font-weight:700;min-height:44px;padding:10px 18px;border:0;border-radius:10px;background:#b3261e;color:#fff;cursor:pointer}
.tcbox{margin:18px auto 0;padding:14px 18px;border-radius:14px;border:1px solid #d9d3c8;background:#fff;color:#14181a}.tcbox p{margin:0 0 6px}.tcbox a{color:#b3261e;font-weight:700}
.nlbox .small{flex-basis:100%;font-size:14px;color:#4d4d4d;margin:0}.nlbox .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
footer a{display:inline-block;margin-right:14px;padding:8px 0}nav.crumbs a{display:inline-block;padding:8px 0}`;
const LOGO = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="#b3261e"/><path d="M14 6a6 6 0 0 0-6 6c0 4.5 6 10 6 10s6-5.5 6-10a6 6 0 0 0-6-6z" fill="#fff"/><circle cx="14" cy="12" r="2.2" fill="#b3261e"/></svg>';

// Google shows about 60-65 characters of a title: shorten the site name on long ones, or drop it
function fitTitle(t) {
  t = String(t); const suf = ' | ' + NAME;
  if (t.length <= 65 || !t.endsWith(suf)) return t;
  const base = t.slice(0, -suf.length);
  return (base + ' | Magpye Map').length <= 65 ? base + ' | Magpye Map' : base;
}
function head({ title: rawTitle, desc: rawDesc, url, type = 'website', extra = '', geo = null, img = null }) {
  const desc = fitDesc(rawDesc), title = fitTitle(rawTitle);
  const g = geo || { region: 'GB-WGN', name: 'Wigan', lat: 53.5451, lng: -2.6325 };
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preload" href="/fonts/PlusJakartaSans.woff2" as="font" type="font/woff2" crossorigin>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(SITE + url)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#b3261e">
<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(SITE + url)}">
${img ? `<meta property="og:image" content="${esc(SITE + img.src)}">\n<meta property="og:image:alt" content="${esc(img.alt || title)}">` : `<meta property="og:image" content="${SITE}/og-maggie.png">\n<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Maggie the magpie, mascot of The Magpye Map: This is your heritage &amp; more">`}
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="${esc(g.region)}"><meta name="geo.placename" content="${esc(g.name)}">
<meta name="geo.position" content="${g.lat};${g.lng}"><meta name="ICBM" content="${g.lat}, ${g.lng}">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
${extra}`;
}

// Ticketmaster's affiliate network (Impact): verifies the site and credits ticket sales from our links.
const IMPACT = `<script type="text/javascript">(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A5746381-251e-4ec2-8f2b-9203920c885a1.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');</script>`;
const IMPACT_HOSTS = 'https://*.impactcdn.com https://*.impactradius-event.com https://*.impact.com https://*.sjv.io https://*.ojrq.net';
function page({ title, desc, url, body, ld: data = [], crumbs = [], geo = null, img = null, wide = false }) {
  const bc = [['Home', '/'], ...crumbs];
  const trail = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: bc.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
${IMPACT}
${head({ title, desc, url, geo, img })}
<style>${SHELL_CSS}${wide ? STORY_CSS : ''}</style>
${[trail, ...data].map(ld).join('\n')}
</head>
<body${wide ? ' class="tale"' : ''}>
<header><a href="/">${LOGO}<span>${NAME}</span></a></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb">${bc.map(([n, u], i) => i < bc.length - 1 ? `<a href="${u}">${esc(n)}</a> › ` : esc(n)).join('')}</nav>
${body}
</main>${wide ? `<script>${LISTEN_JS}</script>` : ''}
<section class="nlbox" aria-labelledby="nlh"><h2 id="nlh">📬 Get the best finds by email</h2><p>Hidden places, dark tales and local legends, straight to your inbox.</p><form method="post" action="/api/list/join"><label>Your email<input type="email" name="email" required maxlength="200" autocomplete="email"></label><label>First name (optional)<input name="first" maxlength="60" autocomplete="given-name"></label><div class="ticks"><label><input type="checkbox" name="lists" value="mm" checked> 🗺️ New places and stories from The Magpye Map</label><label><input type="checkbox" name="lists" value="tc"> ✚ Community news and offers from The Cross Network</label></div><input type="hidden" name="src" value="web-page"><input name="web" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button>📬 Sign me up</button><p class="small">Free. No more than one email a week. We send a link to confirm, and every email has a one-tap way to stop. We never share or sell your email. <a href="/privacy/">Privacy</a></p></form></section>
<aside class="tcbox" aria-label="From the makers of the map"><p><b>Made in Wigan by ${ORG}.</b> We also build websites, print clothing and film from the air, and profits go back into projects like this map.</p><p><a href="https://thecrossnetwork.co.uk/get-started?s=magpye-page">Get a free quote</a></p></aside>
<footer><p><a href="/">Open the map</a><a href="/places/">Places</a><a href="/stories/">Heritage stories</a><a href="/articles/">From the archives</a><a href="/collections/">Collections</a><a href="/guides/">Guides</a><a href="/link-to-us/">Add the map to your site</a><a href="/sources/">Sources</a><a href="/services/">Services</a><a href="/faq/">Questions</a><a href="/#contact">Contact us</a><a href="/privacy/">Privacy and terms</a></p><p class="note">📱 iPhone and Android apps coming soon. <a href="/#more">Add the map to your home screen today</a>.</p><p class="note">© ${new Date().getFullYear()} The Cross Community Network CIC · Company No. 16834292 · <a href="mailto:info@thecrossnetwork.co.uk">info@thecrossnetwork.co.uk</a></p>
<p>${NAME} is made by ${ORG}. <a href="/#contact">Message us</a>. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</p></footer>
${CHAT_TAG(true)}
</body>
</html>
`;
}

const orgLd = { '@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', name: ORG, url: SITE + '/', logo: SITE + '/icon-512.png', contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: SITE + '/#contact', areaServed: 'GB', availableLanguage: 'en-GB' }, areaServed: { '@type': 'City', name: 'Wigan' },
  // the same CIC as thecrossnetwork.co.uk: tie the sites and social pages together for search engines and AI answers
  email: 'info@thecrossnetwork.co.uk', identifier: '16834292', sameAs: ['https://thecrossnetwork.co.uk/', 'https://vcfse.co.uk/', 'https://www.facebook.com/Thecrosscommunitynetwork', 'https://www.instagram.com/thecrosscommunitynetwork', 'https://www.youtube.com/@TheCICInsider', 'https://www.tiktok.com/@the.cross.network'] };
const COUNTY = { C: 'Cheshire', L: 'Lancashire', M: 'Merseyside', N: 'Northern England', W: 'West Midlands', CY: 'Wales', S: 'Scotland', LN: 'London', E: 'East and South East England' };
// the research record of a place: the fields from the heritage database
const COUNTRY = { CY: 'Wales', S: 'Scotland' };
const recRows = p => [['Country', COUNTRY[p.rg] || 'England'], ['County', p.cty || (p.rg ? '' : 'Greater Manchester')], ['Town', p.town || (p.rg ? '' : 'Wigan borough')], ['Type', p.sub], ['Historical period', p.period], ['Designation', p.desig || p.grade], ['Current condition', p.cond], ['Access', p.access], ['Verification', p.ver === 'unverified' ? 'Location not confirmed: research required' : p.ver === 'approximate' ? 'Location approximate: research required' : p.ver === 'confirmed' ? 'Location confirmed' : ''], ['Last checked', p.chk]].filter(r => r[1]);
const placeLd = p => ({
  '@context': 'https://schema.org', '@type': p.cat === 'museum' ? 'Museum' : p.cat === 'nature' ? 'Park' : 'TouristAttraction',
  '@id': SITE + '/places/' + slug(p) + '/#place', name: p.name, description: p.about, url: SITE + '/places/' + slug(p) + '/',
  address: { '@type': 'PostalAddress', streetAddress: p.addr, addressLocality: p.town || (p.rg ? undefined : 'Wigan'), addressRegion: p.cty || (p.rg ? COUNTY[p.rg] : 'Greater Manchester'), addressCountry: 'GB' },
  geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng }, isAccessibleForFree: true, publicAccess: !/Private/.test(p.about || ''),
  ...([p.site, p.ref, p.wiki].filter(u => /^https:\/\//.test(u || '')).length ? { sameAs: [p.site, p.ref, p.wiki].filter(u => /^https:\/\//.test(u || '')) } : {}),
  containedInPlace: p.rg ? { '@type': 'AdministrativeArea', name: p.cty || COUNTY[p.rg] } : { '@type': 'City', name: 'Wigan' },
  ...(recRows(p).length ? { additionalProperty: recRows(p).map(([n, v]) => ({ '@type': 'PropertyValue', name: n, value: v })) } : {}),
  ...(colsOf(p).length ? { isPartOf: colsOf(p).map(k => ({ '@type': 'CollectionPage', name: COLS[k].n, url: SITE + '/collections/' + COL_SLUG[k] + '/' })) } : {}),
});

const files = {};
const put = (f, s) => { files[f] = s; };

// 1. the app itself
{
  let s = app;
  s = s.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="preload" href="/fonts/PlusJakartaSans.woff2" as="font" type="font/woff2" crossorigin>');
  s = s.replace('<style>', '<style>\n' + FONT_CSS + '\n');
  s = s.replace(/<title>[^<]*<\/title>/, '');
  // no street-tile request: the site draws its own map and talks to no other site
  s = s.replace("t.src='https://tile.openstreetmap.org/12/2020/1322.png'", "t.onerror()");
  const appLd = [orgLd,
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#site', name: NAME, url: SITE + '/', inLanguage: 'en-GB', publisher: { '@id': SITE + '/#org' } },
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: NAME, url: SITE + '/', applicationCategory: 'TravelApplication', operatingSystem: 'Any (web browser)', description: DESC, offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, publisher: { '@id': SITE + '/#org' }, inLanguage: 'en-GB' },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Places on the Magpye Map', itemListElement: PLACES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/places/' + slug(p) + '/', name: p.name })) }];
  s = s.replace('<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">',
    head({ title: `${NAME}: ${TAGLINE}`, desc: DESC, url: '/' }).replace('<meta charset="utf-8">\n', '').replace(/<link rel="preload" href="\/fonts\/[^>]*>\n/, '').replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">') + '\n' + appLd.map(ld).join('\n'));
  // a plain-text guide for people and crawlers without JavaScript
  s = s.replace('<body>', `<body>
<noscript><div style="max-width:720px;margin:24px auto;padding:0 20px;font:17px/1.6 system-ui,sans-serif"><p style="font-size:28px;font-weight:800;margin:0">${NAME}</p><p>${esc(DESC)}</p><p>The interactive map needs JavaScript. You can still read about every place:</p><ul>${PLACES.map(p => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a>: ${esc(p.about)}</li>`).join('')}</ul><p><a href="/stories/">Heritage stories</a><a href="/articles/">From the archives</a> · <a href="/faq/">Questions and answers</a> · <a href="/privacy/">Privacy policy</a></p></div></noscript>`);
  // links from the app's More page to the plain pages
  s = s.replace('<a href="#about"><svg', `<a href="/places/"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg><div>Guide to places<span>Every place on the map, with its story, on one page each</span></div></a>
    <a href="/faq/" data-chat-open><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg><div>Ask our AI helper<span>Questions answered from our own pages, or ask for a call back</span></div></a>
    <a href="/faq/"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5"/></svg><div>Questions and answers<span>How it works, points, photos and business listings</span></div></a>
    <a href="#about"><svg`);
  // website sign-in and database: gives the app the same db/user/assets calls it has inside Claude
  // a version number in the address makes browsers fetch the new file after every update
  const webDbVer = (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(path.join(HERE, 'web-db.js'))).digest('hex').slice(0, 10);
  const icalVer = (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(path.join(HERE, 'ical.js'))).digest('hex').slice(0, 10);
  s = s.replace('<head>', '<head>\n' + IMPACT);
  s = s.replace('</head>', `<script>window.MAGPYE_ICAL='/ical.js?v=${icalVer}'</script>\n<script src="/web-db.js?v=${webDbVer}"></script>\n${CHAT_TAG(false)}\n</head>`);
  put('index.html', s);
  put('web-db.js', fs.readFileSync(path.join(HERE, 'web-db.js'), 'utf8'));
  put('chat.js', CHAT_JS);
  put('chat.css', CHAT_CSS);
  put('ical.js', fs.readFileSync(path.join(HERE, 'ical.js'), 'utf8'));
  put('lore.json', JSON.stringify(LORE));
  put('maggie.webp', fs.readFileSync(path.join(ROOT, 'maggie.webp')));
  put('maggie-bird.webp', fs.readFileSync(path.join(ROOT, 'maggie-bird.webp')));
  put('ccn-logo.webp', fs.readFileSync(path.join(ROOT, 'ccn-logo.webp')));
}

// 2. places
put('places/index.html', page({
  title: `Places to explore in Wigan | ${NAME}`, url: '/places/',
  desc: `Every quest site, heritage spot, museum, park and nature reserve on ${NAME}, the free heritage map that started in Wigan and is growing across the UK.`,
  crumbs: [['Places', '/places/']],
  body: `<h1>Places to explore in Wigan</h1><p class="lede">${esc(DEF.explore)}</p>
<ul class="cards">${PLACES.map(p => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a><div class="meta">${esc(CAT[p.cat] || '')} · ${esc(p.addr)}</div><p>${esc(p.about)}</p></li>`).join('')}</ul>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: PLACES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/places/' + slug(p) + '/', name: p.name })) }],
}));
// Community photos: the page asks /api/photos/<place id> for the approved member photos and shows them.
// Built with DOM calls (no HTML strings), and only our own /api/file/ addresses are used.
const PHOTOS_JS = `(()=>{const s=document.getElementById('cph');if(!s||!window.fetch)return;fetch('/api/photos/'+encodeURIComponent(s.dataset.place)).then(r=>r.ok?r.json():null).then(j=>{const g=s.querySelector('.cph');(j&&Array.isArray(j.photos)?j.photos:[]).forEach(x=>{if(!/^\\/api\\/file\\/f[A-Za-z0-9]{10,20}$/.test(x.u))return;const a=document.createElement('a'),i=document.createElement('img');a.href=x.u;i.src=x.u;i.loading='lazy';i.decoding='async';i.alt=(x.title||'Photo of '+s.dataset.name)+(x.by?', shared by '+x.by:'');a.append(i);if(x.by){const c=document.createElement('span');c.textContent=x.by;a.append(c)}g.append(a)});if(g.children.length)s.hidden=false}).catch(()=>{})})()`;
const NW = ['C', 'L', 'M'];
for (const p of PLACES) {
  const where = COUNTY[p.rg] || 'Wigan';
  const st = STORIES.filter(s => s.place === p.id);
  const near = PLACES.filter(q => q !== p).map(q => [q, Math.hypot((q.lat - p.lat) * 111, (q.lng - p.lng) * 66)]).sort((x, y) => x[1] - y[1]);
  const near6 = near.slice(0, 6), within10 = near.filter(x => x[1] <= 10).length;
  const kmTxt = km => km < 1 ? Math.round(km * 1000 / 50) * 50 + ' m' : km.toFixed(1) + ' km';
  // short titles: Google shows about 60 characters
  const tFull = `${p.name}, ${where} | Magpye Map`, tMid = `${p.name} | Magpye Map`;
  const title = tFull.length <= 60 ? tFull : tMid.length <= 60 ? tMid : p.name.slice(0, 60);
  // questions people ask, answered only from the map's own data
  const faq = [
    [`Where is ${p.name}?`, `${p.name} is at ${p.addr}. Its map position is ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}. Check access and opening times before you travel.`],
    [`What is there to see near ${p.name}?`, `Close by on ${NAME}: ${near.slice(0, 3).map(([q, km]) => `${q.name} (about ${kmTxt(km)})`).join(', ')}.${within10 > 3 ? ` ${within10} places on the map are within 10 km.` : ''}`],
    [`Is ${NAME} free to use?`, `Yes. ${NAME} is free to use, and joining is free too.`],
  ];
  put(`places/${slug(p)}/index.html`, page({
    title, geo: { region: p.rg ? 'GB' : 'GB-WGN', name: where, lat: p.lat, lng: p.lng }, url: `/places/${slug(p)}/`,
    desc: `${p.about} ${p.cat === 'quest' ? `A quest site worth ${p.pts} points on ${NAME}.` : (p.rg ? (NW.includes(p.rg) ? `On ${NAME}, the heritage map of Wigan and the North West.` : `On ${NAME}, the heritage map of Wigan and beyond.`) : `On ${NAME}, the heritage map of Wigan.`)}`.slice(0, 300),
    crumbs: [['Places', '/places/'], [p.name, `/places/${slug(p)}/`]],
    body: `<h1>${esc(p.name)}</h1><p class="meta">${esc(CAT[p.cat] || '')} · ${esc(p.addr)}</p><p class="lede">${esc(p.about)}</p>
${p.grade && /^https:\/\/historicengland\.org\.uk\//.test(p.ref || '') ? `<p><b>${esc(p.grade)}.</b> <a href="${esc(p.ref)}">Read the official listing at Historic England</a>. Listing information © Historic England, Open Government Licence v3.0.</p>` : ''}
${p.ver === 'unverified' || p.ver === 'approximate' ? `<p class="warn" role="note"><b>⚠️ ${p.ver === 'unverified' ? 'Location not confirmed' : 'Location approximate'}.</b> The map pin for ${esc(p.name)} may not be in the exact place. Please check it on a map before travelling to this site. ${NAME} accepts no responsibility for anyone who travels without checking first.</p>` : ''}
${recRows(p).length > 3 ? `<h2>Heritage record</h2><table class="rec">${recRows(p).map(([n, v]) => `<tr><th scope="row">${esc(n)}</th><td>${esc(v)}</td></tr>`).join('')}</table>${/^https:\/\/www\.wikidata\.org\//.test(p.wiki || '') ? `<p class="meta">Historical source: <a href="${esc(p.wiki)}">Wikidata record</a>. See also <a href="/sources/">where our heritage information comes from</a>.</p>` : ''}` : ''}
${colsOf(p).length ? `<p class="meta">Part of the discovery collection${colsOf(p).length > 1 ? 's' : ''}: ${colsOf(p).map(k => `<a href="/collections/${COL_SLUG[k]}/">${esc(COLS[k].n)}</a>`).join(', ')}</p>` : ''}
${p.cat === 'quest' ? `<p>This is a quest site. Get within 80 metres of it with the app open and tap <b>Collect</b> to earn <b>${p.pts} points</b>.</p>` : ''}
<a class="btn" href="/#at-${esc(p.id)}">See it on the map</a>${/^https:\/\//.test(p.site || '') ? ` <a class="btn" href="${esc(p.site)}">Official website</a>` : ''}
${st.map(s => `<h2>${esc(s.t)}</h2><p class="meta">${esc(s.when)}</p>${s.p.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}
${(COMMONS[p.id] || []).length ? `<h2>Free photos</h2><p>Open-licence photos of ${esc(p.name)} on Wikimedia Commons:</p><ul>${COMMONS[p.id].map(x => `<li><a href="${esc(x.u)}">${esc(x.t)}</a> by ${esc(x.a)}, <a href="${esc(x.lu)}" rel="license">${esc(x.l)}</a></li>`).join('')}</ul>` : ''}
${loreHtml(p)}
<section id="cph" data-place="${esc(p.id)}" data-name="${esc(p.name)}" hidden><h2>Community photos</h2><p class="meta">Photos of ${esc(p.name)} shared by ${NAME} members and checked by our team. <a href="/#at-${esc(p.id)}">Add your own in the app</a>.</p><div class="cph"></div></section>
<script>${PHOTOS_JS}</script>
<h2>Getting there</h2><p>${esc(p.name)} is at ${esc(p.addr)} (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}). <a href="https://www.openstreetmap.org/?mlat=${p.lat}&amp;mlon=${p.lng}#map=17/${p.lat}/${p.lng}">Open in OpenStreetMap</a>. Always check the location, access and opening times on a map before you travel: ${NAME} accepts no responsibility for journeys made without checking first.${p.src === "osm" ? " Location data © OpenStreetMap contributors (ODbL)." : ""}</p>
<h2>Nearby</h2>${within10 > 1 ? `<p>${within10} places on the map are within 10 km of ${esc(p.name)}. The closest:</p>` : ''}<ul>${near6.map(([q, km]) => `<li><a href="/places/${slug(q)}/">${esc(q.name)}</a>${CAT[q.cat] ? ` (${esc(CAT[q.cat])})` : ''}, about ${kmTxt(km)} away</li>`).join('')}</ul>
<h2>Questions people ask</h2>${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`,
    ld: [placeLd(p), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  }));
}

// 2b. discovery collections and sources
const AREA_OF = p => p.rg ? (COUNTY[p.rg] === 'Cheshire' || COUNTY[p.rg] === 'Lancashire' || COUNTY[p.rg] === 'Merseyside' ? 'North West' : COUNTY[p.rg]) : 'Wigan borough';
put('collections/index.html', page({
  title: `Discovery collections | ${NAME}`, url: '/collections/',
  desc: 'Five themed heritage trails across Britain: forgotten industry, forgotten frontlines, ancient Britain, folklore and legends, and lost and disappearing places.',
  crumbs: [['Collections', '/collections/']],
  body: `<h1>Discovery collections</h1><p class="lede">Themed trails that cross every area of the map, from Wigan to Scotland, Wales, London and the east coast. Pick one to follow in the app, or browse the places below.</p>
<ul class="cards">${Object.keys(COLS).map(k => `<li><a href="/collections/${COL_SLUG[k]}/">${COLS[k].ic} ${esc(COLS[k].n)}</a><div class="meta">${PLACES.filter(p => colsOf(p).includes(k)).length} places</div><p>${esc(COLS[k].d)}.</p></li>`).join('')}</ul>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Discovery collections', itemListElement: Object.keys(COLS).map((k, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/collections/' + COL_SLUG[k] + '/', name: COLS[k].n })) }],
}));
// stories, legends and archive articles as one list (used by the collection, story, archive and tag pages)
const STORY_META = JSON.parse(fs.readFileSync(path.join(ROOT, 'story-meta.json'), 'utf8'));
const tagSlug = t => slug({ name: t });
const sSlug = s => slug({ name: s.t });
const sImg = s => { const m = STORY_META[s.t] || {}; return m.img ? { src: m.img, alt: m.cap, cap: m.cap, credit: m.credit, link: m.link, ai: m.ai } : null; };
const tagsOf = x => x.tags || (STORY_META[x.t] || {}).tags || [];
const chips = (tags, cls = 'tags') => tags.length ? `<div class="${cls}">${tags.map(t => `<a href="/tags/${tagSlug(t)}/">${esc(t)}</a>`).join('')}</div>` : '';
// Smaller pictures (speed test, 31 Dec 2026): tiles use a 560px WebP copy, and big originals (over 100 KB) are served as a
// 1600px JPEG (ImageMagick). Both are made from marketing/graphics/st and /arc, which stay untouched. The whole site must stay under
// Cloudflare's 25 MiB limit (deploy.mjs packs every file into one worker), so only copies that save space are kept.
// A copy is only kept when it is at least a quarter smaller than the original; otherwise the original is used.
const SIZED = /^\/img\/(st|arc)\/([^/]+)\.(jpe?g|png|webp)$/i, SIZED_OK = new Set(), SIZED_FILES = [], BIG = 100 * 1024;
const sized = (src, w) => { const u = SIZED.test(src || '') ? src.replace(SIZED, `/img/$1/w${w}/$2.webp`) : src; return SIZED_OK.has(u) ? u : src; };
{ const crypto = await import('node:crypto'), { execFileSync } = await import('node:child_process'), CACHE = path.join(HERE, '.imgcache');
  fs.mkdirSync(CACHE, { recursive: true }); let made = 0, kept = 0;
  // ImageMagick, as the TCCN build uses: metadata stripped, never cropped or enlarged
  const make = (src, out, w) => { execFileSync('convert', [src, '-auto-orient', '-strip', '-resize', `${w}x${w}>`, ...(out.endsWith('.webp') ? ['-quality', '70', '-define', 'webp:method=6'] : ['-sampling-factor', '4:2:0', '-quality', '74', '-interlace', 'Plane']), out]); made++; };
  for (const d of ['st', 'arc']) for (const f of fs.readdirSync(path.join(ROOT, 'marketing/graphics', d)).filter(x => /\.(jpe?g|png|webp)$/i.test(x))) {
    const src = path.join(ROOT, 'marketing/graphics', d, f), size = fs.statSync(src).size, h = crypto.createHash('sha1').update(fs.readFileSync(src)).digest('hex').slice(0, 16);
    // 1. the tile copy
    const t = path.join(CACHE, `${h}-m560.webp`); if (!fs.existsSync(t)) make(src, t, 560);
    if (fs.statSync(t).size <= size * 0.75) { const rel = `img/${d}/w560/${f.replace(/\.\w+$/, '.webp')}`; SIZED_FILES.push([t, rel]); SIZED_OK.add('/' + rel); kept++; }
    // 2. a lighter original for big JPEGs (same name, so link previews and pages keep working)
    if (size >= BIG && /\.jpe?g$/i.test(f)) { const o = path.join(CACHE, `${h}-m1600.jpg`); if (!fs.existsSync(o)) make(src, o, 1600);
      if (fs.statSync(o).size <= size * 0.85) { SIZED_FILES.push([o, `img/${d}/${f}`]); kept++; } }
  }
  for (const f of fs.readdirSync(CACHE)) if (!/-m(560\.webp|1600\.jpg)$/.test(f)) fs.rmSync(path.join(CACHE, f));
  console.log(`Sized pictures: ${kept} lighter copies used (${made} newly made)`); }
const bg = (i, w) => i ? ` style="background-image:url('${esc(w ? sized(i.src, w) : i.src)}')"` : '';
const credit = i => i ? `<p class="credit${i.ai ? ' ai' : ''}">${esc(i.cap)} ${i.ai ? `<b>${esc(i.credit)}</b>` : i.link ? `<a href="${esc(i.link)}">${esc(i.credit)}</a>` : esc(i.credit)}</p>` : '';
const firstSentence = t => { const m = String(t).match(/^.{40,220}?[.!?](\s|$)/); return m ? m[0].trim() : String(t).slice(0, 180); };
const ITEMS = [
  ...STORIES.map(s => ({ kind: 'story', t: s.t, when: s.when, url: `/stories/${sSlug(s)}/`, sum: firstSentence(s.p[0]), img: sImg(s), tags: tagsOf(s), src: s })),
  ...ARTICLES.map(x => ({ kind: 'article', t: x.t, when: x.when, url: `/articles/${x.slug}/`, sum: x.sum, img: x.img, tags: x.tags || [], src: x, locked: true })),
];
const tile = it => `<a class="tile" href="${it.url}"${bg(it.img, 560)}>${it.img && it.img.ai ? '<span class="ai">AI picture</span>' : ''}<span class="in"><em>${esc(it.when)}${it.locked ? ' · 🔒 Members' : ''}</em><b>${esc(it.t)}</b><small>${esc(it.sum)}</small></span></a>`;
const related = it => { const r = ITEMS.filter(o => o !== it && o.tags.some(t => it.tags.includes(t))).slice(0, 3); return r.length ? `<section class="more"><h2 style="font-family:Georgia,serif">More like this</h2><div class="grid">${r.map(tile).join('')}</div></section>` : ''; };
const kw = it => [...it.tags, 'Wigan history', 'Lancashire heritage'].join(', ');

const COL_PIC = { fh: 'moats', ff: 'battle', ab: 'standishplot', fl: 'boggart', lp: 'burningwell' };
const COL_TAGS = { fh: ['Halls', 'Churches', 'Industry'], ff: ['Civil War', 'Battles'], ab: ['Medieval'], fl: ['Folklore', 'Legends', 'Ghosts', 'Witchcraft', 'Water spirits', 'Curiosities'], lp: ['Mining', 'Canal', 'Industry'] };
for (const k of Object.keys(COLS)) {
  const ps = PLACES.filter(p => colsOf(p).includes(k)), areas = [...new Set(ps.map(AREA_OF))].sort((a, b) => a === 'Wigan borough' ? -1 : b === 'Wigan borough' ? 1 : a.localeCompare(b));
  put(`collections/${COL_SLUG[k]}/index.html`, page({
    title: `${COLS[k].n}: heritage trail | ${NAME}`, url: `/collections/${COL_SLUG[k]}/`, wide: true, img: { src: `/img/st/${COL_PIC[k]}.jpg`, alt: COLS[k].n },
    desc: `${COLS[k].d}. ${ps.length} places on ${NAME}, grouped by area, with their history, condition and access.`.slice(0, 300),
    crumbs: [['Collections', '/collections/'], [COLS[k].n, `/collections/${COL_SLUG[k]}/`]],
    body: `<section class="hero" style="background-image:url('/img/st/${COL_PIC[k]}.jpg')"><div class="in"><span class="kick">Discovery collection · ${ps.length} places</span><h1>${COLS[k].ic} ${esc(COLS[k].n)}</h1><p class="sub">${esc(COLS[k].d)}. Open the map, choose Layers and pick ${esc(COLS[k].n)} to see only these places.</p></div></section><p class="credit ai"><b>AI picture: an imagined scene, not a real photo.</b></p><div class="wrap">${(() => { const rel = ITEMS.filter(i => i.tags.some(t => COL_TAGS[k].includes(t))); return rel.length ? `<h2>Stories to read</h2><div class="grid">${rel.slice(0, 6).map(tile).join('')}</div>` : ''; })()}
${areas.map(a => `<h2>${esc(a)}</h2><ul class="cards">${ps.filter(p => AREA_OF(p) === a).sort((x, y) => x.name.localeCompare(y.name)).map(p => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a><div class="meta">${esc([p.period, p.desig || p.grade, p.cond].filter(Boolean).join(' · ') || CAT[p.cat] || '')}</div><p>${esc(p.about)}</p></li>`).join('')}</ul>`).join('\n')}
<p><a class="btn" href="/">Open the map</a> <a class="btn" href="/collections/">All collections</a></p></div>`,
    ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: COLS[k].n, description: COLS[k].d, url: SITE + `/collections/${COL_SLUG[k]}/`, mainEntity: { '@type': 'ItemList', itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/places/' + slug(p) + '/', name: p.name })) } }],
  }));
}
// topic guides: the nearest places to Wigan for popular searches, built only from the map's own place data
const WIGAN = [53.5450, -2.6318];
const miles = p => { const R = 3958.8, r = x => x * Math.PI / 180, dLa = r(p.lat - WIGAN[0]), dLo = r(p.lng - WIGAN[1]);
  return 2 * R * Math.asin(Math.sqrt(Math.sin(dLa / 2) ** 2 + Math.cos(r(WIGAN[0])) * Math.cos(r(p.lat)) * Math.sin(dLo / 2) ** 2)); };
const GUIDES = [
  { slug: 'historic-places-in-wigan', cat: 'heritage', max: 25, h: 'Wigan history: historic places in and around Wigan',
    t: 'Wigan history: historic places to visit', d: 'Halls, churches, crosses, canals and monuments in and around Wigan, nearest first, with what to look for and links to the official records.',
    i: 'Wigan has centuries of history hidden in plain sight: medieval crosses, old halls, churches, canal works and the traces of coal and cotton. These are the heritage places on the Magpye Map closest to Wigan town centre.' },
  { slug: 'mining-heritage-wigan', cat: 'mining', max: 20, h: 'Wigan mining heritage: coal mining places around Wigan',
    t: 'Wigan mining heritage: pits, memorials and tunnels', d: 'Old pits, soughs, pit wheels and mining memorials around Wigan and the North West, nearest first, from the Magpye Map.',
    i: 'Coal shaped Wigan for hundreds of years. Most pits have gone, but tunnels, memorials, pit wheels and landscapes still tell the story. These are the mining heritage places on the Magpye Map, nearest to Wigan first.' },
  { slug: 'museums-near-wigan', cat: 'museum', max: 20, h: 'Museums near Wigan',
    t: 'Museums near Wigan: days out with history', d: 'The museums nearest to Wigan on the Magpye Map, with distances, so you can plan a day out with history.',
    i: 'Looking for a day out with history? These are the museums on the Magpye Map closest to Wigan. Check opening times and prices with each museum before you travel, as they can change.' },
  { slug: 'parks-and-nature-near-wigan', cat: 'nature', max: 20, h: 'Parks and nature reserves near Wigan',
    t: 'Parks and nature reserves near Wigan', d: 'Parks, flashes, woods and nature reserves near Wigan, nearest first, for walks, wildlife and fresh air.',
    i: 'Much of Wigan’s old mining land is now green space, from flashes full of birds to country parks and woods. These are the parks and nature places on the Magpye Map nearest to Wigan.' },
  { slug: 'hills-and-viewpoints-near-wigan', cat: 'views', max: 20, h: 'Hills and viewpoints near Wigan',
    t: 'Hills and viewpoints near Wigan', d: 'Hills, summits and viewpoints near Wigan for big views across Lancashire and Greater Manchester, nearest first.',
    i: 'On a clear day the hills around Wigan look out over Lancashire, Greater Manchester and beyond. These are the hills and viewpoints on the Magpye Map nearest to Wigan. Check the weather, wear good footwear and stick to paths.' },
  { slug: 'war-memorials-near-wigan', cat: 'memorial', max: 20, h: 'War memorials in Wigan and nearby',
    t: 'War memorials in Wigan and nearby', d: 'War memorials and places of remembrance in and around Wigan, nearest first, from the Magpye Map.',
    i: 'Every town and village around Wigan remembers its people who served. These are the memorials on the Magpye Map nearest to Wigan, with links to their records where we have them.' },
];
// ghost stories and other folklore are separate guides, so each page is about one thing
const GHOSTLY = /ghost|haunt|spectre|apparition|phantom/i;
const loreLine = re => p => { const l = loreOf(p); return l ? (l.f.find(t => !re || re.test(t)) || '') : ''; };
GUIDES.push(
  { slug: 'wigan-ghost-stories', pick: p => { const l = loreOf(p); return !!(l && l.f.some(t => GHOSTLY.test(t))); }, snip: loreLine(GHOSTLY), max: 25, h: 'Wigan ghost stories: haunted places near Wigan',
    t: 'Wigan ghost stories: haunted places to visit', d: 'Haunted halls, grey ladies and ghostly legends told about real places in and around Wigan, nearest first, from the Magpye Map.',
    i: 'Every old town has its ghost stories, and Wigan has plenty. These are the real places near Wigan with a ghost story attached, nearest first, with the tale as it is told. Ghost stories are legends handed down over the years: they are part of a place’s character, not proven history. Always respect private land and visit safely.' },
  { slug: 'halloween-ghost-stories-and-folklore-near-wigan', pick: p => { const l = loreOf(p); return !!(l && l.f.length && !l.f.some(t => GHOSTLY.test(t))); }, snip: loreLine(null), max: 25, h: 'Wigan folklore and legends: boggarts, witches and old tales',
    t: 'Wigan folklore and legends near you', d: 'Boggarts, witches, holy wells and old legends told about real places near Wigan, nearest first, from the Magpye Map.',
    i: 'Long before television, people around Wigan told stories about boggarts, witches, holy wells and strange happenings. These real places near Wigan each have a legend attached, nearest first. Legends are stories handed down over the years: they are part of a place’s character, not proven history.' },
  { slug: 'remembrance-near-wigan', pick: p => p.cat === 'memorial' || colsOf(p).includes('ff'), max: 25, h: 'Remembrance: memorials and battle sites near Wigan',
    t: 'Remembrance: memorials and battle sites near Wigan', d: 'War memorials, battlefields and military history near Wigan for Remembrance, nearest first, from the Magpye Map.',
    i: 'For Remembrance, or any time of year, these are the memorials, battle sites and military history places on the Magpye Map nearest to Wigan, from the Civil War to the World Wars.' },
  { slug: 'days-out-near-wigan', pick: p => ['museum', 'nature', 'views', 'quest'].includes(p.cat), max: 30, h: 'Things to do in and around Wigan',
    t: 'Things to do in Wigan: days out, museums and parks', d: 'Spring, summer and holiday days out near Wigan: museums, parks, nature reserves and viewpoints, nearest first.',
    i: 'Planning a day out for the Easter or summer holidays? These museums, parks, nature reserves and viewpoints are the nearest to Wigan on the Magpye Map. Check opening times and prices with each place before you travel.' },
);
const GUIDE_URLS = ['/guides/', ...GUIDES.map(g => `/guides/${g.slug}/`)];
for (const g of GUIDES) {
  const ps = PLACES.filter(g.pick || (p => p.cat === g.cat)).map(p => ({ p, m: miles(p) })).sort((a, b) => a.m - b.m).slice(0, g.max);
  const closest = ps.slice(0, 3).map(x => x.p.name).join(', ');
  const faq = [
    [`What are the closest ones to Wigan?`, `On the Magpye Map, the nearest are ${closest}.`],
    ['Is the Magpye Map free?', 'Yes. The Magpye Map is free to use, and joining is free too.'],
    ['How do I get directions?', 'Open any place below and use the map to see where it is and plan your route.'],
  ];
  put(`guides/${g.slug}/index.html`, page({
    title: `${g.t} | Magpye Map`.length <= 60 ? `${g.t} | Magpye Map` : g.t, url: `/guides/${g.slug}/`, desc: g.d,
    crumbs: [['Guides', '/guides/'], [g.h, `/guides/${g.slug}/`]],
    body: `<h1>${esc(g.h)}</h1><p>${esc(g.i)}</p><p class="meta">${ps.length} places, nearest to Wigan town centre first. Distances are straight-line miles.</p>
<ol class="cards">${ps.map(({ p, m }) => `<li><a href="/places/${slug(p)}/">${esc(p.name)}</a><div class="meta">${esc([p.addr, m.toFixed(1) + ' miles from Wigan', p.grade || p.desig].filter(Boolean).join(' · '))}</div>${(g.snip && g.snip(p)) || p.about ? `<p>${esc((g.snip && g.snip(p)) || p.about)}</p>` : ''}</li>`).join('')}</ol>
<h2>Questions people ask</h2>${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
<h2>More guides</h2><ul>${GUIDES.filter(o => o !== g).map(o => `<li><a href="/guides/${o.slug}/">${esc(o.h)}</a></li>`).join('')}</ul>
<p><a class="btn" href="/">Open the map</a> <a class="btn" href="/collections/">Discovery collections</a></p>`,
    ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: g.h, itemListElement: ps.map(({ p }, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: SITE + `/places/${slug(p)}/` })) },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  }));
}
put('guides/index.html', page({
  title: 'Guides: heritage and days out near Wigan | Magpye Map', url: '/guides/',
  desc: 'Guides to historic places, mining heritage, museums, parks, viewpoints and memorials near Wigan, built from the Magpye Map.',
  crumbs: [['Guides', '/guides/']],
  body: `<h1>Guides</h1><p>Quick guides to the best of the Magpye Map near Wigan, nearest first.</p><ul class="cards">${GUIDES.map(g => `<li><a href="/guides/${g.slug}/">${esc(g.h)}</a><p>${esc(g.d)}</p></li>`).join('')}</ul>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Magpye Map guides', itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + `/guides/${g.slug}/` })) }],
}));
// "Add this map to your website": a small box other sites can embed, linking back to the Magpye Map
// Magpye Map in VR (/vr/): the page, its bundled 3D code, the public places near Wigan and the story films we host.
// Not live yet: Steve wants it fully built first, so it is only built with VR_PREVIEW=1.
if (process.env.VR_PREVIEW === '1') {
put('vr/index.html', fs.readFileSync(path.join(ROOT, 'vr/index.html'), 'utf8'));
put('vr/vr.bundle.js', fs.readFileSync(path.join(ROOT, 'vr/vr.bundle.js'), 'utf8'));
{
  const near = p => Math.hypot((p.lat - 53.545) * 110.57, (p.lng + 2.632) * 111.32 * Math.cos(53.545 * Math.PI / 180)) <= 30;
  put('vr/places.json', JSON.stringify(PLACES.filter(near).map(p => [p.name, slug(p), +p.lat.toFixed(4), +p.lng.toFixed(4), CAT[p.cat] || '', String(p.about || '').slice(0, 420)])));
  const films = [], MK = path.join(ROOT, 'marketing');
  for (const w of fs.readdirSync(MK).filter(d => /^week-\d{4}-\d\d-\d\d$/.test(d)).sort().reverse()) {
    const dir = path.join(MK, w, 'stories');
    if (!fs.existsSync(path.join(dir, 'stories.json')) || !fs.existsSync(path.join(dir, 'media.json'))) continue;
    const st = JSON.parse(fs.readFileSync(path.join(dir, 'stories.json'), 'utf8')), media = JSON.parse(fs.readFileSync(path.join(dir, 'media.json'), 'utf8'));
    for (const x of (Array.isArray(st) ? st : st.stories || [])) {
      const v = media[x.id + '-reel'], c = media[x.id + '-cover'];
      if (v) films.push({ t: x.headline, v: new URL(v).pathname, c: c ? new URL(c).pathname : '', ai: true });
    }
  }
  put('vr/films.json', JSON.stringify(films));
}
}
put('embed/places.json', JSON.stringify(PLACES.map(p => [p.name, slug(p), +p.lat.toFixed(4), +p.lng.toFixed(4), CAT[p.cat] || ''])));
put('embed/embed.js', `(async () => {
  const q = new URLSearchParams(location.search), all = await (await fetch('/embed/places.json')).json();
  const at = all.find(p => p[1] === q.get('near')) || ['Wigan', '', 53.545, -2.6318];
  const d = p => Math.hypot(p[2] - at[2], (p[3] - at[3]) * Math.cos(at[2] * Math.PI / 180)) * 69.1;
  const list = all.filter(p => p !== at).map(p => [p, d(p)]).sort((a, b) => a[1] - b[1]).slice(0, Math.min(8, +q.get('n') || 5));
  document.getElementById('near').textContent = at[0];
  const ul = document.getElementById('list');
  for (const [p, m] of list) { const li = document.createElement('li'), a = document.createElement('a');
    a.href = 'https://themagpyemap.co.uk/places/' + p[1] + '/'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = p[0];
    const s = document.createElement('small'); s.textContent = ' ' + (p[4] ? p[4] + ' · ' : '') + m.toFixed(1) + ' mi';
    li.append(a, s); ul.append(li); }
})();`);
put('embed/index.html', `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Heritage near you | Magpye Map</title>
<style>body{margin:0;font:14px/1.4 system-ui,sans-serif;color:#1b1b1b;background:#fffaf2}.b{border:2px solid #c8102e;border-radius:12px;padding:12px}h1{font-size:15px;margin:0 0 6px}ul{margin:0;padding-left:18px}li{margin:3px 0}a{color:#0b3d91}small{color:#666}.f{margin-top:8px;font-size:12px}</style></head>
<body><div class="b"><h1>Heritage near <span id="near">Wigan</span></h1><ul id="list"></ul><p class="f"><a href="https://themagpyemap.co.uk/" target="_blank" rel="noopener">Explore more on the free Magpye Map</a></p></div><script src="/embed/embed.js"></script></body></html>`);
put('link-to-us/index.html', page({
  title: 'Add the Magpye Map to your website | Magpye Map', url: '/link-to-us/',
  desc: 'Free box for local groups, schools, pubs and blogs: show heritage places near you on your own website, with a link to the Magpye Map.',
  crumbs: [['Add the map to your website', '/link-to-us/']],
  body: `<h1>Add the Magpye Map to your website</h1>
<p>Run a local group, school, pub, café or blog? You can show the heritage places nearest to you on your own website, free. The box updates itself and links to each place on the Magpye Map.</p>
<h2>1. Copy this code</h2>
<pre style="white-space:pre-wrap;background:#f4efe6;padding:12px;border-radius:8px">&lt;iframe src="https://themagpyemap.co.uk/embed/?near=wigan-pier-basin" title="Heritage near you, from the Magpye Map" width="320" height="260" style="border:0" loading="lazy"&gt;&lt;/iframe&gt;</pre>
<h2>2. Choose your place</h2>
<p>Change <b>wigan-pier-basin</b> to the place nearest you. Find it on the map, open its page, and copy the last part of the web address. For example, <code>themagpyemap.co.uk/places/<b>haigh-hall</b>/</code> means you use <b>haigh-hall</b>. Add <code>&amp;n=8</code> to show up to 8 places.</p>
<h2>3. Paste it into your website</h2>
<p>Most website builders, such as WordPress, Wix and Squarespace, have an “HTML” or “Embed” block. Paste the code there.</p>
<h2>Prefer a simple link?</h2>
<p>Just link to <a href="/">themagpyemap.co.uk</a> with the words “The Magpye Map: free heritage map of Wigan”. Thank you for helping people discover local history.</p>
<h2>Preview</h2>
<iframe src="/embed/?near=wigan-pier-basin" title="Heritage near you, from the Magpye Map" width="320" height="260" style="border:0" loading="lazy"></iframe>`,
}));
const SOURCES = [
  ['Official heritage records', [
    ['Historic England: National Heritage List for England', 'https://historicengland.org.uk/listing/the-list/', 'Listed buildings, scheduled monuments, registered parks and registered battlefields.'],
    ['Historic England Open Data', 'https://opendata-historicengland.hub.arcgis.com/', 'Downloadable mapping of protected sites.'],
    ['Heritage Gateway', 'https://historicengland.org.uk/listing/heritage-gateway/', 'Historic Environment Records from across England in one search, including the Greater Manchester Historic Environment Record.'],
    ['Lancashire Historic Environment Record', 'https://www.lancashire.gov.uk/environment-and-planning/planning/historic-environment-record/', 'More than 40,000 sites across Lancashire, including lesser-known places.'],
    ['Cadw', 'https://cadw.gov.wales/', 'Protected monuments and historic buildings in Wales.'],
    ['Historic Environment Scotland', 'https://www.historicenvironment.scot/', 'Protected monuments and historic buildings in Scotland.'],
    ['Wikidata', 'https://www.wikidata.org/', 'Open data we use to check the location of every regional place.'],
  ]],
  ['Battlefields and military history', [
    ['The Battlefields Trust', 'https://www.battlefieldstrust.com/', 'Historic battlefields across Britain.'],
    ['Imperial War Museums collections', 'https://www.iwm.org.uk/collections', 'Military history, photographs and archives.'],
    ['RAF Museum', 'https://www.rafmuseum.org.uk/', 'RAF history and aviation.'],
    ['Commonwealth War Graves Commission', 'https://www.cwgc.org/', 'Military graves and memorials.'],
    ['US National Archives: military records', 'https://www.archives.gov/research/military', 'Supplementary international military records.'],
  ]],
  ['Wigan', [
    ['Archives: Wigan and Leigh', 'https://archives.wigan.gov.uk/', 'Thousands of photographs and digitised documents from the borough.'],
    ['Wigan Local History and Heritage Society', 'https://wiganlocalhistoryandheritagesociety.org/', 'Talks, research and Wigan history.'],
  ]],
];
put('sources/index.html', page({
  title: `Heritage sources | ${NAME}`, url: '/sources/',
  desc: `Where the heritage information on ${NAME} comes from: Historic England, Heritage Gateway, county records, the Battlefields Trust, military archives and Wigan Archives.`,
  crumbs: [['Sources', '/sources/']],
  body: `<h1>Where our heritage information comes from</h1><p class="lede">We write every description ourselves. Locations, dates and designations are checked against these official records and archives, and each place page says when it was last checked.</p>
${SOURCES.map(([h, l]) => `<h2>${esc(h)}</h2><ul>${l.map(([n, u, d]) => `<li><a href="${esc(u)}">${esc(n)}</a>. ${esc(d)}</li>`).join('')}</ul>`).join('\n')}
<p class="meta">Listing information contains public sector information licensed under the Open Government Licence v3.0. © Historic England. Wikidata is available under CC0.</p>`,
}));

// 3. heritage stories, legends and archive articles: an illustrated index, one page each, and tag pages
put('stories/index.html', page({
  title: `Wigan heritage stories and legends | ${NAME}`, url: '/stories/', wide: true, img: ITEMS[5] && ITEMS[5].img,
  desc: 'True stories and old legends of Wigan and Lancashire: Wigan Pier, Mab’s Cross, witches, boggarts, burning wells, the Civil War and more.',
  crumbs: [['Heritage stories', '/stories/']],
  body: `<section class="hero"${bg(sImg(STORIES.find(s => s.place === 'mabscross')) || ITEMS[0].img)}><div class="in"><span class="kick">The Magpye Map</span><h1>Stories and legends of Wigan</h1><p class="sub">${esc(DEF.heritage)}</p>${chips([...new Set(ITEMS.flatMap(i => i.tags))].slice(0, 12))}</div></section>
<div class="wrap"><h2>Heritage stories</h2><div class="grid">${ITEMS.filter(i => i.kind === 'story').map(tile).join('')}</div>
<h2>From the archives <small style="font-size:15px;color:var(--mut)">for paying members</small></h2><div class="grid">${ITEMS.filter(i => i.kind === 'article').map(tile).join('')}</div>
<p class="meta" style="margin-top:22px">Browse by topic: <a href="/tags/">all tags</a>. Pictures marked “AI picture” are imagined scenes, not real photos.</p></div>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Stories and legends of Wigan', url: SITE + '/stories/', hasPart: ITEMS.map(i => ({ '@type': 'Article', headline: i.t, url: SITE + i.url })) }],
}));
for (const it of ITEMS.filter(i => i.kind === 'story')) {
  const s = it.src, pl = PLACES.find(q => q.id === s.place);
  put(`stories/${sSlug(s)}/index.html`, page({
    title: `${s.t} | ${NAME}`.length <= 70 ? `${s.t} | ${NAME}` : s.t.slice(0, 70), url: it.url, wide: true, img: it.img, desc: s.p.join(' '),
    crumbs: [['Heritage stories', '/stories/'], [s.t, it.url]],
    body: `<section class="hero"${bg(it.img)}><div class="in"><span class="kick">${esc(s.when)}${pl ? ` · ${esc(pl.name)}` : ''}</span><h1>${esc(s.t)}</h1><p class="sub">${esc(it.sum)}</p>${chips(it.tags)}</div></section>${credit(it.img)}
<article class="read">${s.p.map(x => `<p>${esc(x)}</p>`).join('')}${pl ? `<p class="meta" style="font-family:'Plus Jakarta Sans',system-ui"><a href="/places/${slug(pl)}/">Visit ${esc(pl.name)} on the map</a></p>` : ''}${(s.src || []).length ? `<p class="meta" style="font-family:'Plus Jakarta Sans',system-ui">Written in our own words, based on ${s.src.map(r => `<a href="${esc(r[1])}">${esc(r[0])}</a>`).join(' · ')}, with thanks.</p>` : ''}</article>${related(it)}`,
    ld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: s.t, description: it.sum, articleBody: s.p.join('\n\n'), keywords: kw(it), inLanguage: 'en-GB', url: SITE + it.url, ...(it.img ? { image: SITE + it.img.src } : {}), author: { '@id': SITE + '/#org' }, publisher: { '@id': SITE + '/#org' }, ...(pl ? { about: { '@id': SITE + '/places/' + slug(pl) + '/#place' } } : {}) }],
  }));
}

// 3b. From the archives: the full text is for paying members (served by /api/articles), so these pages show
// the picture, the summary and the tags only
put('articles/index.html', page({
  title: `From the archives: Wigan and Leigh history | ${NAME}`, url: '/articles/', wide: true, img: ARTICLES[0] && ARTICLES[0].img,
  desc: 'Short articles on Wigan and Leigh history, retold from Past Forward, the Wigan Heritage Service magazine: folklore, industry, people, sport and everyday life.',
  crumbs: [['From the archives', '/articles/']],
  body: `<section class="hero"${bg(ARTICLES[6] && ARTICLES[6].img)}><div class="in"><span class="kick">For paying members</span><h1>From the archives</h1><p class="sub">We search the highs and lows of the internet to find you places of interest, from Scottish castles to mythical mysteries in the north, east, south and west. We will credit any story we use from another site.</p><p style="margin-top:16px"><a class="btn" href="/#archives">Read them in the app</a> <a class="btn" style="background:rgba(255,255,255,.16)" href="/#join">Become a member</a></p></div></section>
<div class="wrap"><div class="grid">${ITEMS.filter(i => i.kind === 'article').map(tile).join('')}</div><p class="meta" style="margin-top:22px">Want to read more? The full <a href="https://www.wiganlocalhistory.org/archives-wigan-leigh/pastforward-links-to-articles">Past Forward article index</a> lists over a thousand articles.</p></div>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'From the archives', url: SITE + '/articles/', hasPart: ARTICLES.map(x => ({ '@type': 'Article', headline: x.t, url: `${SITE}/articles/${x.slug}/` })) }],
}));
for (const it of ITEMS.filter(i => i.kind === 'article')) {
  const x = it.src, pl = x.place && PLACES.find(q => q.id === x.place);
  put(`articles/${x.slug}/index.html`, page({
    title: `${x.seoT || x.t} | ${NAME}`, url: it.url, desc: x.sum, wide: true, img: x.img,
    crumbs: [['From the archives', '/articles/'], [x.t, it.url]],
    body: `<section class="hero"${bg(x.img)}><div class="in"><span class="kick">${esc(x.cat)} · ${esc(x.when)}${pl ? ` · ${esc(pl.name)}` : ''}</span><h1>${esc(x.t)}</h1><p class="sub">${esc(x.sum)}</p>${chips(it.tags)}</div></section>${credit(x.img)}
<div class="lock"><b>🔒 The full article is for paying members.</b> It helps keep the map free for everyone. <a href="/#archives">Read it in the app</a> or <a href="/#join">become a member</a>.<p class="meta" style="margin:10px 0 0">${x.by ? `${esc(x.byPre || 'In his own words: ')}${esc(x.by)}.${x.src.length ? ' Also using ' : ''}` : 'Written in our own words, based on an article in '}${x.src.map(r => `<a href="${esc(r[1])}">${esc(r[0])}</a>`).join(' · ')}${x.src.length ? ', with thanks.' : ''}</p></div>${related(it)}`,
    ld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: x.t, description: x.sum, keywords: kw(it), isAccessibleForFree: false, inLanguage: 'en-GB', url: SITE + it.url, ...(x.img ? { image: SITE + x.img.src } : {}), author: { '@id': SITE + '/#org' }, publisher: { '@id': SITE + '/#org' }, ...(x.src[0] ? { isBasedOn: x.src[0][1] } : {}) }],
  }));
}

// 3c. tag pages: every story and article on one topic
const TAGS = [...new Set(ITEMS.flatMap(i => i.tags))].sort();
put('tags/index.html', page({
  title: `Wigan history by topic | ${NAME}`, url: '/tags/', wide: true,
  desc: 'Browse Wigan and Lancashire heritage stories by topic: folklore, ghosts, mining, the canal, churches, people, sport and more.',
  crumbs: [['Topics', '/tags/']],
  body: `<div class="wrap"><h1 style="font-family:Georgia,serif">Wigan history by topic</h1>${chips(TAGS)}${TAGS.map(t => `<h2 id="${tagSlug(t)}">${esc(t)}</h2><div class="grid">${ITEMS.filter(i => i.tags.includes(t)).map(tile).join('')}</div>`).join('')}</div>`,
}));
for (const t of TAGS) {
  const its = ITEMS.filter(i => i.tags.includes(t));
  put(`tags/${tagSlug(t)}/index.html`, page({
    title: `${t}: Wigan heritage stories | ${NAME}`.length <= 70 ? `${t}: Wigan heritage stories | ${NAME}` : `${t}: Wigan heritage stories`, url: `/tags/${tagSlug(t)}/`, wide: true, img: (its.find(i => i.img) || {}).img,
    desc: `${its.length} ${its.length === 1 ? 'story' : 'stories'} about ${t.toLowerCase()} from Wigan and Lancashire: ${its.map(i => i.t).join('; ')}.`,
    crumbs: [['Topics', '/tags/'], [t, `/tags/${tagSlug(t)}/`]],
    body: `<section class="hero"${bg((its.find(i => i.img) || {}).img)}><div class="in"><span class="kick">Topic</span><h1>${esc(t)}</h1><p class="sub">${its.length} ${its.length === 1 ? 'story' : 'stories'} from Wigan and Lancashire.</p></div></section><div class="wrap"><div class="grid">${its.map(tile).join('')}</div><p class="meta" style="margin-top:22px"><a href="/tags/">All topics</a> · <a href="/stories/">All stories</a></p></div>`,
    ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t, url: `${SITE}/tags/${tagSlug(t)}/`, hasPart: its.map(i => ({ '@type': 'Article', headline: i.t, url: SITE + i.url })) }],
  }));
}

// 4. questions and answers
put('faq/index.html', page({
  title: `Questions and answers | ${NAME}`, url: '/faq/',
  desc: `How ${NAME} works: what it is, collecting points, sharing old photos of Wigan, listing a business and how your data is used.`,
  crumbs: [['Questions', '/faq/']],
  body: `<h1>Questions and answers</h1>` + FAQ.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('\n'),
  ld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
}));

// 4b. services
const SERVICES = [
  ['Photography competitions', 'Weekly themes split into short tasks, with points or cash prizes and free and paid places.', '/#compete'],
  ['Photography classes and courses', 'Beginner to advanced, out and about around Wigan. One-off sessions or a full course.', '/#services'],
  ['Photography equipment', 'Advice on cameras, lenses and kit, and help sourcing what you need.', '/#services'],
  ['Book a photographer', 'Events, businesses, products, portraits and property across Wigan and the North West.', '/#services'],
  ['Book a drone operator', 'Aerial photos and video by a qualified operator: property, land, events and inspections.', '/#services'],
  ['Workwear: design, print and supply', 'Branded workwear and uniforms. We design your logo, print it and supply the garments.', '/#services'],
  ['App development', `We designed and built ${NAME} ourselves. Tell us your idea and we will quote for building yours.`, '/#services'],
];
put('services/index.html', page({
  title: `Services: photography, drone, workwear and apps | ${NAME}`, url: '/services/',
  desc: `${ORG} offers photography classes, photographers and drone operators to book, branded workwear printing and app development in Wigan. Ask for a quote.`,
  crumbs: [['Services', '/services/']],
  body: `<h1>Services</h1><p class="lede">${esc(ORG)} offers photography, drone work, workwear and app building. Ask for a quote in the app and we reply, usually within two working days.</p>` +
    SERVICES.map(([t, d, h]) => `<h2>${esc(t)}</h2><p>${esc(d)}</p><p><a href="${h}">${h === '/#compete' ? 'See competitions' : 'Ask for a quote'}</a></p>`).join('\n'),
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `Services from ${ORG}`, itemListElement: SERVICES.map(([t, d], i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: t, description: d, areaServed: 'Wigan', provider: { '@type': 'Organization', name: ORG } } })) }],
}));

// 5. privacy and about
put('privacy/index.html', page({
  title: `Privacy policy and terms of use | ${NAME}`, url: '/privacy/', desc: `How ${ORG} collects, uses and protects your information on ${NAME}, and our terms of use.`,
  crumbs: [['Privacy and terms', '/privacy/']], body: `<h1>Privacy policy and terms of use</h1>${md(DEF.privacy)}`,
}));
put('about/index.html', page({
  title: `About the free Wigan heritage map | ${NAME}`, url: '/about/', desc: `${NAME} is made by ${ORG} to turn Wigan’s overlooked places into destinations.`,
  crumbs: [['About', '/about/']], body: `<h1>About ${NAME}</h1>${md(DEF.about)}`, ld: [orgLd],
}));
put('404.html', page({ title: `Page not found | ${NAME}`, url: '/404', desc: 'This page could not be found.', body: '<h1>Page not found</h1><p>That page isn’t here. <a href="/">Open the map</a> or browse <a href="/places/">places in Wigan</a>.</p>' }).replace('index, follow', 'noindex'));

// 6. crawler files
const urls = ['/', '/places/', ...GUIDE_URLS, '/link-to-us/', ...PLACES.map(p => `/places/${slug(p)}/`), '/collections/', ...Object.keys(COLS).map(k => `/collections/${COL_SLUG[k]}/`), '/sources/', '/stories/', ...STORIES.map(x => `/stories/${sSlug(x)}/`), '/articles/', ...ARTICLES.map(x => `/articles/${x.slug}/`), '/tags/', ...TAGS.map(t => `/tags/${tagSlug(t)}/`), '/services/', '/faq/', '/about/', '/privacy/'];
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
// IndexNow key (public by design): lets Bing and other IndexNow search engines recrawl changed pages quickly
put('7baa135a081547dcb3c69448136ee40d.txt', '7baa135a081547dcb3c69448136ee40d');
put('googlea8e6dc6e7fd171a4.html', 'google-site-verification: googlea8e6dc6e7fd171a4.html');
put('robots.txt', `# ${NAME}\n# Search engines and AI assistants are welcome to read and cite these pages.\nUser-agent: *\nAllow: /\n# the site's behind-the-scenes connections are not pages (photos and films under /api/file/ are fine)\nDisallow: /api/\nAllow: /api/file/\n\nSitemap: ${SITE}/sitemap.xml\n`);
put('llms.txt', `# ${NAME}

> ${DESC}

${NAME} is made by ${ORG}, a community interest company in Wigan, Greater Manchester, UK. It is free to use in any web browser. Contact: the Message us form at ${SITE}/#contact

## Key facts
- What: a free interactive heritage map, started in Wigan and growing across the UK, with quest sites, heritage stories, a community photo archive, monthly photo competitions and a local business directory.
- Where: Wigan, Greater Manchester, England, including Wigan Pier, the Leeds and Liverpool Canal, Trencherfield Mill, the Wigan Flashes and Haigh Woodland Park.
- Cost: free for visitors. Businesses can be listed for £10 a month or £100 a year.
- How points work: get within 80 metres of a quest site and tap Collect.

## Pages
- [Places to explore in Wigan](${SITE}/places/): every place on the map, with address, coordinates and story
- [Every place as plain text](${SITE}/api/places.txt): name, type, coordinates and link for each public place, updated as places are added (also ?format=json)
${PLACES.map(p => `- [${p.name}](${SITE}/places/${slug(p)}/): ${p.about}`).join('\n')}
- [Discovery collections](${SITE}/collections/): ${Object.keys(COLS).map(k => `[${COLS[k].n}](${SITE}/collections/${COL_SLUG[k]}/)`).join('; ')}
- [Heritage sources](${SITE}/sources/): the official records and archives behind the map
- [Heritage stories](${SITE}/stories/): ${STORIES.map(s => s.t).join('; ')}
- [From the archives](${SITE}/articles/): ${ARTICLES.map(x => x.t).join('; ')}
- [Questions and answers](${SITE}/faq/)
- [About](${SITE}/about/)
- [Privacy policy](${SITE}/privacy/)
`);

// 6b. notes for the website AI helper (/api/chat answers only from these; deploy.mjs packs them into the worker)
{ const rd = f => files[f] || '';
  put('chat-kb.json', JSON.stringify([
    ...buildKb(rd, SITE, ['/about/', '/faq/', '/services/', ...GUIDE_URLS, '/privacy/', '/sources/', '/stories/', '/collections/', '/link-to-us/']),
    ...buildKb(rd, SITE, PLACES.map(p => `/places/${slug(p)}/`), summaryChunk)])); }

// 7. app manifest, headers and redirects
put('manifest.webmanifest', JSON.stringify({ name: NAME, short_name: 'Magpye Map', description: DESC, lang: 'en-GB', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#b3261e', categories: ['travel', 'education', 'navigation'], icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
put('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=(self), payment=(), usb=()
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://utt.impactcdn.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://upload.wikimedia.org https://tile.openstreetmap.org ${IMPACT_HOSTS}; font-src 'self'; connect-src 'self' ${IMPACT_HOSTS}; frame-src 'self' https://www.youtube-nocookie.com https://www.google.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'

/embed/*
  ! X-Frame-Options
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors *

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
put('_redirects', `/map / 301\n/index.html / 301\n/events /#whatson 301\n/events/ /#whatson 301\n/_blob/ / 301\n/_blob / 301\n`);
// the private page customers reach from the feedback email (not in the sitemap, never indexed)
put('feedback/index.html', fs.readFileSync(new URL('./feedback.html', import.meta.url), 'utf8'));
put('icon.svg', LOGO.replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"'));

// Anti-XSS: allow only the inline scripts we wrote ourselves. Each one is listed by its fingerprint (hash),
// so any script an attacker manages to inject into a page will not run.
{
  const { createHash } = await import('node:crypto'), hashes = new Set();
  for (const [f, s] of Object.entries(files)) if (f.endsWith('.html'))
    for (const m of String(s).matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g))
      if (!/ld\+json/.test(m[1])) hashes.add(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  if (!files['_headers'].includes("script-src 'self' 'unsafe-inline' ")) throw new Error('CSP: script-src not found');
  files['_headers'] = files['_headers'].replace("script-src 'self' 'unsafe-inline' ", `script-src 'self' ${[...hashes].join(' ')} `);
}
fs.rmSync(OUT, { recursive: true, force: true });
for (const [f, s] of Object.entries(files)) { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'marketing/fonts/PlusJakartaSans.ttf'), path.join(OUT, 'fonts/PlusJakartaSans.ttf'));
fs.copyFileSync(path.join(ROOT, 'marketing/fonts/PlusJakartaSans.woff2'), path.join(OUT, 'fonts/PlusJakartaSans.woff2'));
// Link preview picture with Maggie, the mascot (Steve, 24 Dec 2026). Source: marketing/graphics/og-src/og.html. The old
// buildings picture (fb-landscape.png) stays in marketing/graphics for other uses.
for (const f of ['og.png', 'og-maggie.png']) fs.copyFileSync(path.join(ROOT, 'marketing/graphics/og-maggie.png'), path.join(OUT, f));
// pictures for the archive articles and the stories (AI ones are labelled wherever they are shown)
for (const d of ['st']) { fs.mkdirSync(path.join(OUT, 'img', d), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, 'marketing/graphics', d))) fs.copyFileSync(path.join(ROOT, 'marketing/graphics', d, f), path.join(OUT, 'img', d, f)); }
// New map engine (Steve, 30 Dec 2026): Leaflet and its pin-grouping add-on, free and open source, served from our own site.
fs.mkdirSync(path.join(OUT, 'vendor/leaflet'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'site/vendor/leaflet'))) fs.copyFileSync(path.join(ROOT, 'site/vendor/leaflet', f), path.join(OUT, 'vendor/leaflet', f));
fs.mkdirSync(path.join(OUT, 'img/arc'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'marketing/graphics/arc'))) fs.copyFileSync(path.join(ROOT, 'marketing/graphics/arc', f), path.join(OUT, 'img/arc', f));
for (const [c, rel] of SIZED_FILES) { fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true }); fs.copyFileSync(c, path.join(OUT, rel)); }
// PNG icons, drawn with the browser that ships with Playwright
const { chromium } = createRequire(import.meta.url)('playwright');
const br = await chromium.launch(); const pg = await br.newPage();
for (const [f, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-512-maskable.png', 512, 0.12], ['apple-touch-icon.png', 180, 0.1], ['app-icon-1024.png', 1024, 0.1]]) {
  await pg.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await pg.setContent(`<body style="margin:0;background:#b3261e;display:grid;place-items:center;height:${size}px">${LOGO.replace('width="28" height="28"', `width="${inner}" height="${inner}"`)}</body>`);
  await pg.screenshot({ path: path.join(OUT, f) });
}
await br.close();
console.log(`Built ${Object.keys(files).length + 7} files for ${SITE} in ${path.relative(process.cwd(), OUT)}`);
