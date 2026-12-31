// The Magpye Map website: connects the app to the website's own sign-in and database (/api).
// Gives the app the same db / user / assets calls it uses inside Claude, so the app code stays the same.
// Signed out: the app runs in guest mode (map and free places only) and shows a sign-in form where needed.
(function () {
  'use strict';
  // The website uses the light colours unless the visitor picks dark (the map was too dark on PCs set to dark mode).
  try { document.documentElement.dataset.theme = localStorage.getItem('mm-theme') || 'light'; } catch (e) { document.documentElement.dataset.theme = 'light'; }
  const POLL_MS = 20000, HDR = { 'content-type': 'application/json', 'x-magpye': '1' };
  const api = async (path, opt = {}) => {
    const r = await fetch('/api' + path, { credentials: 'same-origin', ...opt });
    const j = await r.json().catch(() => ({ ok: false, error: 'Something went wrong (error ' + r.status + '). Please try again.' }));
    if (!r.ok || j.ok === false) { const e = new Error(j.error || 'Something went wrong.'); e.code = r.status; throw e; }
    return j;
  };
  const meP = api('/me').catch(() => ({ signedIn: false, off: true })); // off: we couldn't ask, so members aren't locked out by a bad connection

  let me = { signedIn: false, off: true }; // until the server answers, nobody is asked to sign in
  meP.then(m => { me = m; });

  // ---------- local copy of the data, kept fresh by polling ----------
  let cache = {}, since = 0, started = null, timer = null;
  const subs = [];
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const snapDoc = p => { const v = cache[p]; return { id: p.split('/').pop(), exists: v !== undefined, data: () => clone(v) }; };
  const snapCol = (name, o) => {
    let ds = Object.keys(cache).filter(p => p.startsWith(name + '/') && p.split('/').length === 2).map(snapDoc);
    if (o.ob) { const [f, dir] = o.ob; ds.sort((a, b) => { const x = a.data()[f] ?? 0, y = b.data()[f] ?? 0; return dir === 'desc' ? (y > x ? 1 : y < x ? -1 : 0) : (x > y ? 1 : x < y ? -1 : 0); }); }
    if (o.lim) ds = ds.slice(0, o.lim);
    return { docs: ds };
  };
  const fire = changed => subs.forEach(s => {
    const hit = s.kind === 'doc' ? changed.has(s.path) : [...changed].some(p => p.startsWith(s.path + '/'));
    if (hit) try { s.f(s.kind === 'doc' ? snapDoc(s.path) : snapCol(s.path, s.o)); } catch (e) { console.error(e); }
  });
  const pull = async () => {
    try {
      const j = await api('/sync?since=' + since), changed = new Set();
      for (const d of j.docs) { if (d.d === null) delete cache[d.p]; else cache[d.p] = d.d; changed.add(d.p); }
      since = Math.max(since, (j.now || 0) - 2000);
      if (changed.size) fire(changed);
    } catch (e) { if (e.code === 401) location.reload(); }
  };
  const start = () => started || (started = pull().then(() => {
    timer = setInterval(() => { if (document.visibilityState === 'visible') pull(); }, POLL_MS);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  }));

  const doc = path => ({
    onSnapshot: (f, onErr) => { const s = { kind: 'doc', path, f }; subs.push(s); start().then(() => f(snapDoc(path))).catch(e => onErr && onErr(e)); return () => subs.splice(subs.indexOf(s), 1); },
    get: async () => { await start(); return snapDoc(path); },
    set: async v => { await api('/doc', { method: 'PUT', headers: HDR, body: JSON.stringify({ p: path, d: v }) }); cache[path] = clone(v); fire(new Set([path])); },
    delete: async () => { await api('/doc', { method: 'DELETE', headers: HDR, body: JSON.stringify({ p: path }) }); delete cache[path]; fire(new Set([path])); },
  });
  const collection = name => {
    const o = {}, q = {
      orderBy: (f, dir) => (o.ob = [f, dir], q), limit: n => (o.lim = n, q), doc: id => doc(name + '/' + id),
      onSnapshot: (f, onErr) => { const s = { kind: 'col', path: name, f, o: { ...o } }; subs.push(s); start().then(() => f(snapCol(name, s.o))).catch(e => onErr && onErr(e)); return () => subs.splice(subs.indexOf(s), 1); },
      add: async v => { const id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await doc(name + '/' + id).set(v); return { id }; },
    };
    return q;
  };
  const assets = { upload: async blob => { const j = await api('/file', { method: 'POST', headers: { 'content-type': blob.type || 'image/jpeg', 'x-magpye': '1' }, body: blob }); return { id: j.id, url: j.url }; } };

  // ---------- sign-in form, shown by the app wherever sign-in is needed ----------
  const PEND = 'mm-signin', PEND_MS = 15 * 60 * 1000;
  const pending = () => { try { const p = JSON.parse(localStorage.getItem(PEND) || 'null'); return p && p.email && Date.now() - p.at < PEND_MS ? p : null; } catch (e) { return null; } };
  const setPending = p => { try { if (p) localStorage.setItem(PEND, JSON.stringify(p)); else localStorage.removeItem(PEND); } catch (e) { /* private mode: the form still works while the page stays open */ } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Google and Facebook buttons: an extra way in, shown only when switched on. Google refuses to open inside other apps'
  // built-in browsers, and the phone app uses the email code, so the buttons stay hidden there.
  const inApp = () => !!window.Capacitor || /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
  const SOC = { google: ['Continue with Google', '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.600-.1-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.900 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>'], facebook: ['Continue with Facebook', '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M24 12a12 12 0 1 0-13.900 11.900v-8.400h-3V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.400l-.5 3.500h-2.900v8.400A12 12 0 0 0 24 12z"/></svg>'] };
  const social = () => { const on = (!me.signedIn && !inApp() && Array.isArray(me.social) ? me.social : []).filter(k => SOC[k]); return on.map(k => '<a class="btn socb ' + k + '" href="/api/auth/' + k + '">' + SOC[k][1] + '<span>' + SOC[k][0] + '</span></a>').join(''); };
  const form = () => { const p = pending(); return '<form class="card f" id="wSignIn" novalidate><h3>Sign in or join free</h3>' +
    '<p class="note">Enter your email and we\'ll send you a 6-digit code and a sign-in button. No password needed.</p>' +
    '<div id="wStep1"' + (p ? ' class="hide"' : '') + '><label>Email<input id="wEmail" type="email" maxlength="200" autocomplete="email" required value="' + esc(p ? p.email : '') + '"></label>' +
    '<div class="row"><button class="btn" id="wSend">Email me a code</button></div></div>' +
    '<div id="wStep2"' + (p ? '' : ' class="hide"') + '>' + (p ? '<p class="note" id="wSent">We sent a code to <b>' + esc(p.email) + '</b>. Check your email (and junk folder), then come back here and type it in. This page will wait for you.</p>' : '') +
    '<label>6-digit code<input id="wCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" value="' + esc(p && p.code || '') + '"></label>' +
    '<div class="row"><button class="btn" id="wVerify">Sign in</button><button class="btn ghost" type="button" id="wBack">Use a different email</button></div></div>' +
    '<span class="msg" id="wMsg" role="alert"></span>' + (social() ? '<p class="note socor">or</p><div class="socbs">' + social() + '</div>' : '') +
    '<p class="note">By signing in you agree to our <a href="#privacy">terms of use</a> and <a href="#privacy">privacy policy</a>. The Magpye Map is a brand of The Cross Community Network CIC.</p></form>'; };
  const say = (t, ok) => { const m = document.getElementById('wMsg'); if (m) { m.textContent = t; m.className = 'msg ' + (ok ? 'ok' : 'bad'); } };
  const show = step => { document.getElementById('wStep1').classList.toggle('hide', step !== 1); document.getElementById('wStep2').classList.toggle('hide', step !== 2); };
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'wSignIn') return; e.preventDefault();
    const email = document.getElementById('wEmail').value.trim(), two = !document.getElementById('wStep2').classList.contains('hide');
    try {
      if (!two) { say('Sending…', true); await api('/auth/start', { method: 'POST', headers: HDR, body: JSON.stringify({ email }) }); setPending({ email, at: Date.now() }); show(2); say('Check your email (and junk folder) for the code. This page will wait for you.', true); document.getElementById('wCode').focus(); }
      else { await api('/auth/verify', { method: 'POST', headers: HDR, body: JSON.stringify({ email, code: document.getElementById('wCode').value.trim() }) }); setPending(null); say('Signed in.', true); location.hash = '#me'; location.reload(); }
    } catch (err) { say(err.message); }
  });
  document.addEventListener('click', e => {
    if (e.target.id === 'wBack') { setPending(null); const n = document.getElementById('wSent'); if (n) n.remove(); show(1); say(''); }
    if (e.target.closest('[data-wsignout]')) api('/auth/logout', { method: 'POST', headers: HDR }).finally(() => { location.hash = '#map'; location.reload(); });
  });

  // keep a half-typed code if the page redraws while the visitor is typing
  document.addEventListener('input', e => { if (e.target.id === 'wCode') { const p = pending(); if (p) setPending({ ...p, code: e.target.value.slice(0, 6) }); } });
  window.MAGPYE_WEB = {
    ready: meP.then(() => {}),
    form, social, get waitingForCode() { return !me.signedIn && !!pending(); }, get email() { return me.email || ''; }, get signedIn() { return !!me.signedIn; }, get off() { return !!me.off; },
    signOut: () => '<button class="btn sm ghost" type="button" data-wsignout>Sign out</button>',
    // a trusted member's own photo goes live without review (the server checks the trust)
    publish: (k, at = {}) => api('/publish', { method: 'POST', headers: HDR, body: JSON.stringify({ k, lat: at.lat, lng: at.lng }) }),
    // news feed: post, comment, delete and (admins) review; the server checks age, author, trust and limits
    news: (op, body) => api('/news/' + op, { method: 'POST', headers: HDR, body: JSON.stringify(body) }),
    promo: code => api('/promo/use', { method: 'POST', headers: HDR, body: JSON.stringify({ code }) }),
    refCode: () => api('/ref/code', { method: 'POST', headers: HDR, body: '{}' }),
    remind: id => api('/remind', { method: 'POST', headers: HDR, body: JSON.stringify({ id }) }),
    // staff: email a customer the private link to leave feedback on a paid job
    askFeedback: id => api('/job/feedback-ask', { method: 'POST', headers: HDR, body: JSON.stringify({ id }) }),
    // our own website statistics (totals only, no cookies) and, for staff, reading them back
    hit: o => { try { fetch('/api/hit', { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'content-type': 'text/plain' }, body: JSON.stringify(Object.assign({ site: 'mm' }, o)) }).catch(() => {}); } catch (e) { /* never let statistics break the app */ } },
    insights: days => api('/insights?days=' + (+days || 30)),
    digestNow: () => api('/insights/digest', { method: 'POST', headers: HDR, body: '{}' }),
    esc,
  };
  window.claude = {
    use: async k => {
      const m = await meP;
      if (!m.signedIn) return null;
      if (k === 'db') return { doc, collection };
      if (k === 'user') return { id: async () => m.id, canEdit: async () => !!m.admin, isOwner: async () => !!m.owner };
      if (k === 'assets') return assets;
      return null;
    },
  };
})();
