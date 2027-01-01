// The website AI helper's chat box (Steve, 1 Jan 2027), shared by The Magpye Map and thecrossnetwork.co.uk.
// Load it with <script src="/chat.js" data-site="tccn|magpye" data-api="<api base>" [data-fab="0"] defer>.
// data-fab="0" hides the floating button: then any element with data-chat-open opens the box.
// Questions go to /api/chat, which answers only from our own pages. "Ask for a call back" sends an ordinary enquiry
// (/api/tccn/lead) that appears in the admin panel. The chat so far is kept in this browser tab only (sessionStorage).
// Talk mode (Steve: "a chat / speech option"): the browser's own speech service turns speech into text, and the
// device's built-in computer voice reads replies aloud. Each part only shows where the browser supports it.
(() => {
  'use strict';
  const me = document.currentScript, site = me && me.dataset.site === 'tccn' ? 'tccn' : 'magpye';
  const API = (me && me.dataset.api) || '/api', FAB = !me || me.dataset.fab !== '0', KEY = 'ai-chat-' + site, MAX = 600;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const TTS = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // line icons (Lucide-style shapes, drawn in the text colour); fixed strings only, never visitor text
  const ICON = {
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    speaker: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    web: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M2 8h20"/>',
    drone: '<circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/><path d="m7 7 2 2M17 7l-2 2M7 17l2-2M17 17l-2-2"/>',
    shirt: '<path d="M20.4 6.6 16 3a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.2 1.3L5 10.5l2-1V21h10V9.5l2 1 1.6-2.6a1 1 0 0 0-.2-1.3z"/>',
    pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
    video: '<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12M12 12H5v4.5M12 12h7v4.5"/>',
    pin: '<path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    ghost: '<path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
    shop: '<path d="M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 14v7h14v-7M10 21v-5h4v5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  };
  const svg = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
  const T = site === 'tccn'
    ? { name: 'TCCN', title: 'TCCN AI helper', sub: 'Websites · Drones · Print · Video', avatar: '/img/ccn-logo.webp', privacy: 'https://thecrossnetwork.co.uk/privacy/', about: 'other',
        hello: 'Hiya! What can we help with?', teasers: ['Need a website?', 'Drone roof check?', 'Custom tees?', 'Ask us anything'],
        tiles: [['web', 'Websites', 'What websites do you build, and what do they cost?'], ['drone', 'Drone & aerial', 'What drone services do you offer?'], ['shirt', 'Tees & print', 'Can you print custom t-shirts and workwear?'],
          ['pen', 'Logos & flyers', 'Can you design a logo, flyers and business cards?'], ['video', 'Video', 'Do you make videos for businesses?'], ['tree', 'Roots', 'Tell me about your surname certificates.']] }
    : { name: 'The Magpye Map', title: 'Magpye AI helper', sub: 'Places · Stories · Points · Photos', avatar: '/maggie-bird.webp', privacy: '/privacy/', about: 'map',
        hello: 'Hiya! What would you like to find?', teasers: ['Ghost stories?', 'Free days out?', 'How do points work?', 'Ask us anything'],
        tiles: [['pin', 'Explore places', 'What can I explore on the Magpye Map?'], ['ghost', 'Ghost stories', 'Where are the best ghost stories near Wigan?'], ['star', 'Collect points', 'How do I collect points?'],
          ['camera', 'Old photos', 'Can I share an old photo of Wigan?'], ['shop', 'List a business', 'How do I list my business on the map?'], ['sun', 'Free days out', 'What free days out are there near Wigan?']] };
  const NEEDS = [['websites', 'A website'], ['media', 'Photos and video'], ['drone', 'Drone and aerial work'], ['apparel', 'Clothing and print'], ['roots', 'Roots: family heritage'], ['community', 'Community work'], ['map', 'The Magpye Map'], ['other', 'Something else']];
  const OWN = /^https:\/\/(thecrossnetwork\.co\.uk|themagpyemap\.co\.uk)\//;
  let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(m => m && (m.r === 'u' || m.r === 'a') && typeof m.t === 'string').slice(-20); } catch { msgs = []; }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, label, icon, text, size) => { const b = el('button', cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); if (icon) b.innerHTML = svg(icon, size); if (text) b.append(el('span', '', text)); return b; };
  const avatar = () => { const i = el('img', 'aichat-av'); i.src = T.avatar; i.alt = ''; i.width = 40; i.height = 40; i.decoding = 'async'; return i; };

  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = (me && me.src ? new URL('chat.css', me.src).pathname : '/chat.css') + (me && me.src && me.src.includes('?') ? me.src.slice(me.src.indexOf('?')) : '');
  document.head.appendChild(css);

  // ---- floating button: logo, "Ask us" and a changing teaser line (stops after one round)
  const root = el('div', 'aichat'); root.dataset.site = site;
  const fab = el('button', 'aichat-fab'); fab.type = 'button'; fab.setAttribute('aria-label', 'Ask our AI helper a question'); fab.setAttribute('aria-expanded', 'false');
  const fabTxt = el('span', 'aichat-fab-txt'), tease = el('span', 'aichat-fab-tease', T.teasers[0]);
  fabTxt.append(el('b', 'aichat-fab-t', 'Ask us'), tease);
  fab.append(avatar(), fabTxt, el('span', 'aichat-ping'));
  let ti = 0, teaseTimer = null;
  const quiet = () => { if (teaseTimer) clearInterval(teaseTimer); teaseTimer = setTimeout(() => fab.classList.add('aichat-quiet'), 3500); };
  if (FAB && !CALM) teaseTimer = setInterval(() => { ti += 1; tease.textContent = T.teasers[ti]; if (ti >= T.teasers.length - 1) quiet(); }, 3500);
  else if (FAB) teaseTimer = setTimeout(() => fab.classList.add('aichat-quiet'), 8000);

  // ---- the box
  const box = el('div', 'aichat-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T.title); box.hidden = true;
  const head = el('div', 'aichat-head'), ht = el('div', 'aichat-ht'), htx = el('div', 'aichat-htx'), tl = el('div', 'aichat-tl');
  tl.append(el('b', '', T.title), el('span', 'aichat-badge', 'AI'));
  htx.append(tl, el('span', 'aichat-sub', T.sub));
  ht.append(avatar(), htx);
  const close = btn('aichat-x', 'Close the chat', 'x');
  head.append(ht, close);
  // Chat / Talk switch (Talk only where the browser can listen)
  const modes = el('div', 'aichat-modes'); modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', 'How would you like to ask?');
  const mChat = btn('aichat-mode', '', 'chat', 'Type', 18), mTalk = btn('aichat-mode', '', 'mic', 'Talk', 18);
  mChat.dataset.mode = 'chat'; mTalk.dataset.mode = 'talk';
  modes.append(mChat); if (SR) modes.append(mTalk); else modes.hidden = true;
  // the AI notice: open at first, then it folds into one small line (tap to read it again) once they pick Type or Talk or ask (Steve, 1 Jan 2027)
  const note = el('details', 'aichat-note'); note.open = true;
  const noteSum = el('summary', 'aichat-note-s'); noteSum.append(el('b', 'aichat-note-ai', 'AI'), el('span', '', 'I’m an AI, not a person'), el('span', 'aichat-note-more', 'tap to read'));
  note.append(noteSum, el('p', '', `I answer from ${T.name}’s own web pages, so I can get things wrong. For anything important, ask for a call back.`));
  if (SR) note.append(el('p', '', TTS ? 'In Talk mode, your browser turns your voice into text. Replies are read out by your device’s computer voice, not a real person.' : 'In Talk mode, your browser turns your voice into text.'));
  const tuck = () => { note.open = false; box.classList.add('aichat-used'); };
  const log = el('div', 'aichat-log'); log.setAttribute('aria-live', 'polite');
  // welcome: what we offer, as bright tiles that each ask about one service
  const welcome = el('div', 'aichat-welcome');
  const hello = el('p', 'aichat-hello', T.hello);
  const tiles = el('div', 'aichat-tiles');
  T.tiles.forEach(([ic, label, q], i) => { const b = btn('aichat-tile aichat-t' + i, label + ': ' + q, ic, label, 26); b.dataset.q = q; b.addEventListener('click', () => ask(q)); tiles.append(b); });
  welcome.append(hello, tiles, el('p', 'aichat-small', 'Tap one, or ask your own question below.'));
  // once they've asked something, the services stay one tap away as a row of small chips (Steve: "show people what we offer")
  const more = el('div', 'aichat-more'); more.hidden = true; more.setAttribute('role', 'group'); more.setAttribute('aria-label', 'Ask about something else');
  T.tiles.forEach(([ic, label, q], i) => { const b = btn('aichat-chip aichat-t' + i, label + ': ' + q, ic, label, 16); b.addEventListener('click', () => ask(q)); more.append(b); });
  // typing row
  const form = el('form', 'aichat-form'), input = el('textarea', 'aichat-in');
  input.rows = 1; input.maxLength = MAX; input.placeholder = 'Type your question…'; input.setAttribute('aria-label', 'Your question');
  const micSmall = SR ? btn('aichat-mic', 'Speak your question', 'mic') : null;
  const send = btn('aichat-send', 'Send', 'send'); send.type = 'submit';
  form.append(input); if (micSmall) form.append(micSmall); form.append(send);
  // talk panel: one big button, what it heard, and a plain note about the voices used
  const talk = el('div', 'aichat-talk'); talk.hidden = true;
  const bigMic = btn('aichat-bigmic', 'Tap and speak', 'mic', '', 40), talkSay = el('p', 'aichat-talk-txt', 'Tap the microphone and ask your question.'), heard = el('p', 'aichat-heard');
  talkSay.setAttribute('role', 'status'); heard.setAttribute('aria-live', 'polite');
  const talkWords = el('div', 'aichat-talk-w'), bars = el('span', 'aichat-bars'); bars.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 5; i++) bars.append(el('i'));
  talk.append(bigMic, talkWords, bars); talkWords.append(talkSay, heard, el('p', 'aichat-small aichat-talk-fine', TTS ? 'Your browser turns your voice into text. Replies are read out by your device’s computer voice, not a real person.' : 'Your browser turns your voice into text.'));
  const cbBtn = btn('aichat-cb', '', 'phone', 'Ask for a call back', 18);
  const cb = buildCallBack();
  box.append(head, modes, note, log, welcome, more, form, talk, cbBtn, cb);
  root.append(box); if (FAB) root.append(fab);

  // ---- reading replies aloud (the device's computer voice)
  let mode = 'chat', speaking = null;
  const voice = () => { const v = TTS ? speechSynthesis.getVoices() : []; return v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
  const sayIdle = b => { if (!b) return; b.innerHTML = svg('speaker', 18); b.classList.remove('on'); b.setAttribute('aria-label', 'Listen (computer voice)'); };
  function hush() { if (TTS) speechSynthesis.cancel(); const b = speaking; speaking = null; root.classList.remove('speaking'); if (b && b !== true) sayIdle(b); }
  function sayAloud(text, b) {
    if (!TTS) return;
    const same = speaking && speaking === b; hush(); if (same) return;
    const u = new SpeechSynthesisUtterance(String(text).slice(0, 900)); u.lang = 'en-GB'; const v = voice(); if (v) u.voice = v;
    u.onend = u.onerror = () => { if (speaking === (b || true)) { speaking = null; sayIdle(b); root.classList.remove('speaking'); } };
    speaking = b || true; root.classList.add('speaking');
    if (b) { b.innerHTML = svg('stop', 18); b.classList.add('on'); b.setAttribute('aria-label', 'Stop reading'); }
    speechSynthesis.speak(u);
  }

  function bubble(m) {
    const d = el('div', 'aichat-m ' + (m.r === 'u' ? 'aichat-u' : 'aichat-a'));
    d.append(el('p', '', m.t));
    if (m.r !== 'a') return d;
    const links = (m.links || []).map(x => typeof x === 'string' ? { u: x, t: '' } : x).filter(x => x && OWN.test(String(x.u)));
    if (links.length) {
      const l = el('div', 'aichat-links');
      links.forEach(x => { const a = el('a', 'aichat-link'); a.href = x.u; a.innerHTML = svg('arrow', 14);
        a.append(String(x.t || '').trim() || String(x.u).replace(/^https:\/\/[^/]+\/?/, '').replace(/\/$/, '').replace(/-/g, ' ') || 'Home page'); l.append(a); });
      d.append(l);
    }
    const tools = el('div', 'aichat-tools');
    if (TTS && m.t) { const s = btn('aichat-say', 'Listen (computer voice)', 'speaker', '', 18); s.addEventListener('click', () => sayAloud(m.t, s)); tools.append(s); }
    if (m.off) { const b = btn('aichat-cb aichat-cb-in', '', 'phone', 'Ask for a call back', 16); b.addEventListener('click', openCallBack); tools.append(b); }
    if (tools.childNodes.length) d.append(tools);
    return d;
  }
  function draw() {
    log.replaceChildren(...msgs.map(bubble));
    welcome.hidden = msgs.length > 0 || !cb.hidden;
    log.hidden = msgs.length === 0 || !cb.hidden;
    more.hidden = msgs.length === 0 || !cb.hidden || mode === 'talk';
    const ms = log.querySelectorAll('.aichat-m'), last = ms[ms.length - 1], q = ms[ms.length - 2];
    log.scrollTop = last && last.classList.contains('aichat-a') && q ? q.offsetTop - 12 : log.scrollHeight;
  }
  let busy = false;
  async function ask(q) {
    q = String(q || '').trim().slice(0, MAX);
    if (!q || busy) return;
    if (listening) dropRec(); // a tile or the Send button while listening: stop listening first
    tuck(); busy = true; send.disabled = true; input.value = ''; hush();
    msgs.push({ r: 'u', t: q }); draw();
    const wait = el('div', 'aichat-m aichat-a aichat-wait'); wait.setAttribute('role', 'status'); wait.append(el('span', 'aichat-sr', 'The AI helper is thinking'), el('i'), el('i'), el('i'));
    log.append(wait); log.scrollTop = log.scrollHeight;
    let a;
    try {
      const r = await fetch(API + '/chat', { method: 'POST', credentials: site === 'magpye' ? 'same-origin' : 'omit', headers: { 'content-type': 'application/json', ...(site === 'magpye' ? { 'x-magpye': '1' } : {}) },
        body: JSON.stringify({ site, msgs: msgs.slice(-6).map(m => ({ r: m.r, t: m.t })) }) });
      const j = await r.json().catch(() => ({}));
      a = j.ok ? { r: 'a', t: String(j.reply || ''), links: Array.isArray(j.links) ? j.links.slice(0, 3) : [], off: !!j.off } : { r: 'a', t: j.error || 'Sorry, something went wrong. Please try again.', off: r.status >= 500 };
    } catch { a = { r: 'a', t: 'Sorry, I couldn’t connect. Check your internet and try again, or ask for a call back.', off: true }; }
    wait.remove(); msgs.push(a); save(); draw();
    busy = false; send.disabled = false;
    if (mode === 'talk') { talkSay.textContent = 'Tap the microphone to ask another question.'; sayAloud(a.t, log.querySelector('.aichat-m:last-child .aichat-say')); }
    else input.focus();
  }
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); } });

  // ---- listening: the browser's own speech service turns speech into text; we only ever get the text
  // iPhone Safari can get stuck "listening" and never say it has finished, so every way out (close, Type, a tile,
  // a call back, tapping the microphone again) resets the chat straight away, and a timer ends a take that hangs (Steve, 1 Jan 2027: fix v2).
  const IDLE = 'Tap the microphone and ask your question.', LISTEN_MAX = 15000, QUIET_MS = 3000, STOP_WAIT = 2500;
  let rec = null, listening = false, recTimer = 0;
  const setListening = v => { listening = v; root.classList.toggle('listening', v); bigMic.setAttribute('aria-label', v ? 'Stop listening' : 'Tap and speak'); if (micSmall) micSmall.setAttribute('aria-label', v ? 'Stop listening' : 'Speak your question'); };
  function dropRec(msg) {
    clearTimeout(recTimer); const r = rec; rec = null;
    if (r) { r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch {} }
    setListening(false); heard.textContent = ''; if (msg) talkSay.textContent = msg;
  }
  function listen(toInput) {
    if (!SR || busy) return;
    if (listening && rec) { const r = rec; try { r.stop(); } catch {} clearTimeout(recTimer); recTimer = setTimeout(() => { if (rec === r) r.onend ? r.onend() : dropRec(IDLE); }, STOP_WAIT); return; }
    hush(); dropRec();
    const r = rec = new SR(); r.lang = 'en-GB'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
    let final = '', said = '';
    const watch = ms => { clearTimeout(recTimer); recTimer = setTimeout(() => { if (rec === r) r.onend(); }, ms); };
    r.onresult = e => { let t = ''; final = ''; for (const x of e.results) { t += x[0].transcript; if (x.isFinal) final += x[0].transcript; } said = t; if (toInput) input.value = t; else heard.textContent = '“' + t.trim() + '”'; watch(QUIET_MS); };
    r.onerror = e => { final = said = ''; talkSay.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Your microphone is blocked. Allow it in your browser settings, or type instead.'
      : e.error === 'no-speech' ? 'I didn’t hear anything. Tap the microphone and try again.' : 'Sorry, I didn’t catch that. Try again, or type instead.'; };
    r.onend = () => {
      if (rec !== r) return;
      const q = (final || said).trim(), heardNothing = !q && listening;
      dropRec(heardNothing && talkSay.textContent.startsWith('Listening') ? 'I didn’t hear anything. Tap the microphone and try again.' : '');
      if (!q) return; if (toInput) { input.value = q; input.focus(); } else ask(q);
    };
    try { r.start(); setListening(true); talkSay.textContent = 'Listening… ask your question.'; heard.textContent = ''; watch(LISTEN_MAX); } catch { dropRec(); }
  }
  bigMic.addEventListener('click', () => listen(false));
  if (micSmall) micSmall.addEventListener('click', () => listen(true));
  function setMode(m) {
    mode = SR && m === 'talk' ? 'talk' : 'chat';
    for (const b of [mChat, mTalk]) b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
    form.hidden = mode === 'talk' || !cb.hidden; talk.hidden = mode !== 'talk' || !cb.hidden;
    more.hidden = msgs.length === 0 || !cb.hidden || mode === 'talk';
    if (mode !== 'talk' && listening) dropRec(IDLE);
    (mode === 'talk' ? bigMic : input).focus();
  }
  mChat.addEventListener('click', () => { tuck(); setMode('chat'); }); mTalk.addEventListener('click', () => { tuck(); setMode('talk'); });

  // ---- call back form (an ordinary enquiry, shown in the admin panel)
  function buildCallBack() {
    const f = el('form', 'aichat-cbf'); f.hidden = true; f.noValidate = true;
    f.append(el('h3', '', 'Ask for a call back'), el('p', 'aichat-small', 'A person from our team will reply, usually within two working days. We mostly reply by email, but add your number if you’d like us to ring you.'));
    const row = (label, inp) => { const l = el('label', '', label); l.append(inp); f.append(l); return inp; };
    const mk = (type, name, auto, req) => { const i = el('input'); i.type = type; i.name = name; if (auto) i.autocomplete = auto; if (req) i.required = true; return i; };
    const first = row('First name', mk('text', 'first', 'given-name', true)), email = row('Email', mk('email', 'email', 'email', true)), phone = row('Phone number (if you’d like a call)', mk('tel', 'phone', 'tel'));
    const about = el('select'); about.name = 'need'; for (const [k, n] of NEEDS) { const o = el('option', '', n); o.value = k; if (k === T.about) o.selected = true; about.append(o); }
    row('What’s it about?', about);
    const msg = el('textarea'); msg.name = 'msg'; msg.rows = 3; msg.maxLength = 900; row('Your message', msg);
    const hp = mk('text', 'website'); hp.tabIndex = -1; hp.autocomplete = 'off'; const hpw = el('div', 'aichat-hp'); hpw.setAttribute('aria-hidden', 'true'); hpw.append(hp); f.append(hpw);
    const ag = el('label', 'aichat-agree'), agree = mk('checkbox', 'agree'), pl = el('a', '', 'privacy policy'); pl.href = T.privacy; pl.target = '_blank'; pl.rel = 'noopener';
    const agt = el('span'); agt.append('I agree to the ', pl, ' so you can reply to me.'); ag.append(agree, agt); f.append(ag);
    const out = el('p', 'aichat-small aichat-out'); out.setAttribute('role', 'status');
    const go = el('button', 'aichat-send aichat-go', 'Send'), back = el('button', 'aichat-back', 'Back to the chat'); go.type = 'submit'; back.type = 'button';
    const btns = el('div', 'aichat-btns'); btns.append(back, go); f.append(out, btns);
    back.addEventListener('click', () => showChat());
    f.addEventListener('submit', async e => {
      e.preventDefault(); out.textContent = '';
      if (first.value.trim().length < 2) return (out.textContent = 'Please add your first name.', first.focus());
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) return (out.textContent = 'Please add a valid email address, like name@example.com.', email.focus());
      if (!agree.checked) return (out.textContent = 'Please tick to agree to the privacy policy.', agree.focus());
      go.disabled = true; out.textContent = 'Sending…';
      try {
        const r = await fetch(API + '/tccn/lead', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json', ...(site === 'magpye' ? { 'x-magpye': '1' } : {}) },
          body: JSON.stringify({ first: first.value, email: email.value, phone: phone.value, needs: [about.value], msg: ('Call back asked for from the ' + T.name + ' chat box. ' + msg.value).slice(0, 1000), agree: true, src: 'chat-' + site, website: hp.value }) });
        const j = await r.json().catch(() => ({}));
        if (j.ok) { f.replaceChildren(el('h3', '', 'Thanks, ' + first.value.trim() + '!'), el('p', '', 'We’ve got your message and a person will get back to you soon. We’ve emailed you a copy.')); const b2 = el('button', 'aichat-back', 'Back to the chat'); b2.type = 'button'; b2.addEventListener('click', () => showChat()); f.append(b2); }
        else out.textContent = j.error || 'Sorry, that didn’t send. Please try again.';
      } catch { out.textContent = 'Sorry, that didn’t send. Check your internet and try again.'; }
      go.disabled = false;
    });
    f.prefill = t => { if (!msg.value) msg.value = t || ''; };
    return f;
  }
  function showChat() { cb.hidden = true; note.hidden = false; cbBtn.hidden = false; modes.hidden = !SR; draw(); setMode(mode); }
  function openCallBack() { open(); dropRec(IDLE); hush(); [note, log, welcome, more, form, talk, cbBtn, modes].forEach(x => (x.hidden = true)); cb.hidden = false; const last = [...msgs].reverse().find(m => m.r === 'u'); cb.prefill(last ? last.t : ''); cb.querySelector('input').focus(); }
  cbBtn.addEventListener('click', openCallBack);

  function open() { if (!box.hidden) return; box.hidden = false; root.classList.add('on'); fab.setAttribute('aria-expanded', 'true'); if (teaseTimer) { clearInterval(teaseTimer); clearTimeout(teaseTimer); } fab.classList.add('aichat-quiet'); draw(); if (cb.hidden) setMode(mode); }
  function shut() { box.hidden = true; root.classList.remove('on'); fab.setAttribute('aria-expanded', 'false'); dropRec(listening ? IDLE : ''); hush(); if (FAB) fab.focus(); }
  fab.addEventListener('click', () => (box.hidden ? open() : shut()));
  close.addEventListener('click', shut);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-chat-open]'); if (t) { e.preventDefault(); open(); } });
  window.AIChat = { open, close: shut };
  const mount = () => document.body.append(root);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
