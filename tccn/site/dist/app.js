// TCCN site behaviour: menus, gallery, price guide, contact, Q&A search, share.
(() => {
  'use strict';
  const WA = '447863617999', EMAIL = 'info@thecrossnetwork.co.uk';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const waUrl = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  document.documentElement.classList.add('js');

  // ---- website statistics, run by us (no Google, no cookies, no IP addresses kept).
  // We only count totals: pages viewed, searches, the country and region a visit comes from, phone or computer.
  // Visitors can turn it off on the privacy page; it is also off when the browser asks not to be tracked.
  const API = 'https://themagpyemap.co.uk/api';
  // Email list sign-up in the footer (Steve, 23 Dec 2026): sent to the Magpye Map server, which emails a confirm link.
  // Without scripts the form still posts and gets a short page back.
  document.addEventListener('submit', e => {
    const f = e.target.closest && e.target.closest('form.nl-f'); if (!f) return; e.preventDefault();
    const m = f.querySelector('.nl-msg'), b = f.querySelector('button'), say = (t, c) => { m.textContent = t; m.className = 'nl-msg ' + (c || ''); };
    const email = f.email.value.trim(), lists = [...f.querySelectorAll('[name=lists]:checked')].map(x => x.value);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Please add a valid email address.', 'bad'); f.email.focus(); return; }
    if (!lists.length) { say('Please tick at least one box.', 'bad'); return; }
    b.disabled = true; say('Sending…');
    fetch(API + '/list/join', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, first: f.first.value.trim(), lists, src: 'tccn-footer', web: f.web.value }) })
      .then(r => r.json().then(j => ({ r, j })).catch(() => ({ r, j: {} })))
      .then(({ r, j }) => { if (!r.ok || !j.ok) { b.disabled = false; say(j.error || 'That didn’t work. Please try again.', 'bad'); return; } say('✅ ' + j.msg, 'ok'); })
      .catch(() => { b.disabled = false; say('No connection. Please try again.', 'bad'); });
  });
  const statsOff = () => { try { if (localStorage.getItem('tccn-nostats') === '1') return true; } catch (_) { /* storage blocked */ } return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'; };
  const stat = body => {
    if (statsOff()) return;
    try { fetch(API + '/hit', { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'content-type': 'text/plain' }, body: JSON.stringify(Object.assign({ site: 'tc' }, body)) }).catch(() => {}); } catch (_) { /* never let statistics break the page */ }
  };
  {
    let first = false; try { first = !sessionStorage.getItem('tccn-visit'); sessionStorage.setItem('tccn-visit', '1'); } catch (_) { first = true; }
    const w = innerWidth, dev = w < 700 ? 'mobile' : w < 1100 ? 'tablet' : 'desktop';
    stat({ path: location.pathname.replace(/\/+$/, '') || '/', first, ref: first ? document.referrer : '', dev });
  }
  // Funnel counts (totals only): which buttons send people to the enquiry page, WhatsApp, email or The Magpye Map.
  // start.js reports the enquiry steps through the same counter.
  document.addEventListener('tccn-stat', e => stat({ ev: 'act', a: String(e.detail || '') }));
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const h = a.getAttribute('href');
    const go = /^\/get-started/.test(h) ? 'start' : /^https:\/\/wa\.me\//.test(h) ? 'whatsapp' : /^mailto:/.test(h) ? 'email' : /^https:\/\/themagpyemap\.co\.uk/.test(h) ? 'map' : '';
    if (go) stat({ ev: 'act', a: 'go:' + go });
  });
  $$('[data-nostats]').forEach(b => {
    const paint = () => { const off = statsOff(); b.textContent = off ? 'Statistics are off on this device. Turn them back on' : 'Turn statistics off on this device'; b.setAttribute('aria-pressed', off); };
    paint();
    b.addEventListener('click', () => { try { if (statsOff()) localStorage.setItem('tccn-nostats', '0'); else localStorage.setItem('tccn-nostats', '1'); } catch (_) { /* storage blocked */ } paint(); });
  });

  // ---- mobile menu
  const mb = $('.menu-b'), mn = $('#mnav');
  if (mb && mn) mb.addEventListener('click', () => {
    const open = mb.getAttribute('aria-expanded') !== 'true';
    mb.setAttribute('aria-expanded', open); mn.hidden = !open;
    mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  // ---- services dropdown (click, hover on desktop, Escape to close)
  $$('.dd').forEach(dd => {
    const b = $('.dd-b', dd);
    const set = on => { dd.classList.toggle('open', on); b.setAttribute('aria-expanded', on); };
    b.addEventListener('click', () => set(!dd.classList.contains('open')));
    dd.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && set(true));
    dd.addEventListener('mouseleave', () => matchMedia('(hover:hover)').matches && set(false));
    dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) set(false); });
    dd.addEventListener('keydown', e => { if (e.key === 'Escape') { set(false); b.focus(); } });
  });

  // ---- gallery: filters + lightbox with arrows and swipe
  $$('.chips [data-filter]').forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.filter, box = c.closest('.wrap');
    $$('[data-filter]', box).forEach(x => x.setAttribute('aria-pressed', x === c));
    $$('.g-it', box).forEach(it => { it.hidden = !!f && it.dataset.cat !== f; });
  }));
  let lb, items = [], idx = 0;
  const show = i => {
    idx = (i + items.length) % items.length;
    const it = items[idx], im = $('img', lb), src = $('img', it);
    im.src = it.dataset.full; im.alt = src.alt; $('p', lb).textContent = src.alt;
  };
  const lightbox = () => {
    if (lb) return lb;
    lb = document.createElement('dialog'); lb.className = 'lb'; lb.setAttribute('aria-label', 'Image viewer');
    const img = document.createElement('img'), p = document.createElement('p');
    const mk = (cls, label, txt, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lb-b ' + cls; b.setAttribute('aria-label', label); b.textContent = txt; b.addEventListener('click', fn); return b; };
    lb.append(img, p, mk('lb-prev', 'Previous image', '‹', () => show(idx - 1)), mk('lb-next', 'Next image', '›', () => show(idx + 1)), mk('lb-x', 'Close', '×', () => lb.close()));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });
    document.body.append(lb); return lb;
  };
  $$('[data-gallery]').forEach(g => g.addEventListener('click', e => {
    const it = e.target.closest('.g-it'); if (!it) return;
    items = $$('.g-it', g).filter(x => !x.hidden); lightbox(); show(items.indexOf(it)); lb.showModal();
  }));

  // ---- drone price guide
  const est = $('[data-est]');
  if (est) {
    const fmt = n => '£' + Number(n).toLocaleString('en-GB');
    const upd = () => {
      const o = est.job.selectedOptions[0], far = est.miles.value === '1';
      $('[data-est-price]', est).textContent = fmt(o.dataset.p) + (far ? ' + travel' : '');
      $('[data-est-note]', est).textContent = far ? 'Travel beyond 10 miles is quoted separately when you book.' : 'Travel within 10 miles of Wigan is included.';
    };
    est.addEventListener('change', upd); upd();
    est.addEventListener('submit', e => {
      e.preventDefault();
      const o = est.job.selectedOptions[0], where = est.where.value.trim().slice(0, 40);
      const t = `Hi TCCN, I'd like a quote for: ${o.textContent} (from ${fmt(o.dataset.p)}).` + (where ? ` Location: ${where}.` : '') + (est.miles.value === '1' ? ' It is more than 10 miles from Wigan.' : '');
      location.href = waUrl(t);
    });
  }

  // ---- contact form: builds a WhatsApp or email message; nothing is stored here
  const cf = $('[data-contact]');
  if (cf) {
    const pre = new URLSearchParams(location.search).get('s');
    const r = pre && $(`input[name=topic][value="${CSS.escape(pre)}"]`, cf); if (r) r.checked = true;
    cf.addEventListener('submit', e => {
      e.preventDefault();
      const err = $('.form-err', cf), topic = $('input[name=topic]:checked', cf);
      const name = cf.name.value.trim(), msg = cf.msg.value.trim(), where = cf.where.value.trim();
      const miss = !topic ? 'Please choose what we can help with.' : !name ? 'Please add your name.' : msg.length < 5 ? 'Please tell us a little about what you need.' : '';
      err.hidden = !miss; err.textContent = miss;
      if (miss) { (!topic ? $('input[name=topic]', cf) : !name ? cf.name : cf.msg).focus(); return; }
      const label = topic.nextElementSibling.textContent;
      stat({ ev: 'act', a: 'enquiry:' + topic.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) });
      const text = `Hi TCCN, my name is ${name}.\nI'm getting in touch about: ${label}.` + (where ? `\nLocation: ${where}` : '') + `\n\n${msg}`;
      location.href = (e.submitter && e.submitter.value === 'mail')
        ? `mailto:${EMAIL}?subject=${encodeURIComponent('Enquiry: ' + label)}&body=${encodeURIComponent(text)}`
        : waUrl(text);
    });
  }

  // ---- HOLD and Stripe Payment Links, set by the team in the Magpye Map admin.
  // If the status can't be read, the site carries on as normal without the pay buttons.
  let onHold = false, payLinks = {};
  const STRIPE_LINK = /^https:\/\/(buy|donate)\.stripe\.com\/[A-Za-z0-9_]{4,80}$/;
  fetch('https://themagpyemap.co.uk/api/tccn/status', { credentials: 'omit' }).then(r => r.ok ? r.json() : null).then(st => {
    if (!st || !st.ok) return;
    onHold = !!st.hold; payLinks = st.pay && typeof st.pay === 'object' ? st.pay : {};
    const bar = $('[data-holdbar]');
    if (bar && onHold) { if (st.msg) $('[data-holdmsg]', bar).textContent = String(st.msg).slice(0, 300); bar.hidden = false; }
    $$('[data-pay]').forEach(b => { b.hidden = onHold || !STRIPE_LINK.test(payLinks[b.dataset.pay] || ''); });
    const anyPay = $$('[data-pay]').some(b => !b.hidden);
    $$('[data-paynote]').forEach(n => { n.hidden = !anyPay; });
    $$('[data-holdnote]').forEach(n => { n.hidden = !onHold; });
  }).catch(() => {});

  // ---- "Join our network": the page a visitor lands on is always open; their first click asks them to join.
  // They can skip (we ask again on a later visit, at most every SKIP_DAYS days). Members are never asked again.
  const jd = $('[data-join]');
  let openJoin = null;
  if (jd && typeof jd.showModal === 'function') {
    const KEY = 'tccn-join', SKIP_DAYS = 3, API = 'https://themagpyemap.co.uk/api/tccn/';
    const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
    const asked = v => { try { if (v) sessionStorage.setItem(KEY, '1'); return sessionStorage.getItem(KEY) === '1'; } catch { return true; } };
    const shouldAsk = () => {
      const s = store(KEY) || '';
      if (s === 'member' || asked()) return false;
      const t = +(s.split(':')[1] || 0);
      return !(s.startsWith('skip:') && Date.now() - t < SKIP_DAYS * 864e5);
    };
    const f1 = $('[data-join-1]', jd), f2 = $('[data-join-2]', jd), f3 = $('[data-join-3]', jd);
    let pending = null, bypass = false, email = '';
    const step = n => { [f1, f2, f3].forEach((f, i) => { f.hidden = i !== n - 1; }); const first = $('input:not([type=checkbox]), button', [f1, f2, f3][n - 1]); if (first) first.focus(); };
    const err = (f, m) => { const e = $('[data-join-err]', f); e.textContent = m || ''; e.hidden = !m; };
    const carryOn = () => {
      const p = pending; pending = null; if (jd.open) jd.close();
      if (!p) return;
      if (p.href) { if (p.newTab) window.open(p.href, '_blank', 'noopener'); else location.href = p.href; }
      else if (p.el && document.contains(p.el)) { bypass = true; p.el.click(); bypass = false; }
    };
    const skip = () => { if (store(KEY) !== 'member') store(KEY, 'skip:' + Date.now()); carryOn(); };
    // Never stand between a visitor and an enquiry: links to the enquiry or contact page, WhatsApp, email and phone,
    // and anything inside a form, go straight through. They can still join later (or from the thank-you message).
    const ENQUIRE = 'a[href^="/get-started"], a[href^="/contact"], a[href^="https://wa.me/"], a[href^="mailto:"], a[href^="tel:"], form *, [data-lead-done] *';
    document.addEventListener('click', e => {
      if (bypass || e.defaultPrevented || e.button !== 0) return;
      const el = e.target.closest('a[href], button, [role=button], .g-it');
      // the AI chat box is left alone too: catching a tap there left the chat stuck under the join box (Steve, 1 Jan 2027)
      if (!el || jd.contains(el) || el.matches(ENQUIRE) || el.closest('.menu-b, summary, .skip, .aichat') || el.hasAttribute('aria-expanded') || !shouldAsk()) return;
      e.preventDefault(); e.stopPropagation();
      asked(true);
      pending = el.matches('a[href]') ? { href: el.href, newTab: el.target === '_blank' || e.ctrlKey || e.metaKey } : { el };
      err(f1, ''); step(1); jd.showModal();
    }, true);
    openJoin = () => { pending = null; asked(true); err(f1, ''); step(1); jd.showModal(); };
    $$('[data-join-open]').forEach(b => { b.hidden = store(KEY) === 'member'; b.addEventListener('click', openJoin); });
    jd.addEventListener('cancel', e => { e.preventDefault(); skip(); });
    $$('[data-join-skip]', jd).forEach(b => b.addEventListener('click', skip));
    $('[data-join-back]', jd).addEventListener('click', () => step(1));
    $('[data-join-done]', jd).addEventListener('click', carryOn);
    const post = (path, body) => fetch(API + path, { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(r => r.json().catch(() => ({})).then(d => (r.ok && d.ok ? d : Promise.reject(new Error(d.error || 'Something went wrong. Please try again.')))));
    // a call back is optional: the phone box only shows (and is only needed) when it's ticked (Steve, 1 Jan 2027)
    const callme = $('[data-join-callme]', f1), phoneRow = $('[data-join-phone]', f1);
    callme.addEventListener('change', () => { phoneRow.hidden = !callme.checked; if (callme.checked) f1.phone.focus(); });
    f1.addEventListener('submit', e => {
      e.preventDefault();
      const v = { first: f1.first.value.trim(), last: f1.last.value.trim(), email: f1.email.value.trim(), age16: f1.age16.checked, agree: f1.agree.checked, mkt: f1.mkt.checked,
        callme: callme.checked, phone: callme.checked ? f1.phone.value.trim() : '', interests: $$('input[name=interests]:checked', f1).map(i => i.value) };
      const miss = v.first.length < 2 ? 'Please add your first name.' : v.last.length < 2 ? 'Please add your surname.' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) ? 'Please add a valid email address.'
        : v.callme && !v.phone ? 'Please add your phone number so we can call you back.' : v.callme && !/^\+?[0-9 ()-]{10,20}$/.test(v.phone) ? 'Please check your phone number.'
        : !v.age16 ? 'Please confirm you’re 16 or over.' : !v.agree ? 'Please agree to the privacy policy to join.' : '';
      if (miss) return err(f1, miss);
      const b = $('button[value=join]', f1); b.disabled = true; err(f1, '');
      post('join', v).then(() => { email = v.email; $('[data-join-email]', f2).textContent = email; f2.code.value = ''; err(f2, ''); step(2); })
        .catch(x => err(f1, x.message)).finally(() => { b.disabled = false; });
    });
    f2.addEventListener('submit', e => {
      e.preventDefault();
      const code = f2.code.value.replace(/\D/g, '');
      if (code.length !== 6) return err(f2, 'Please type the 6-digit code from the email.');
      const b = $('button[value=verify]', f2); b.disabled = true; err(f2, '');
      post('verify', { email, code }).then(d => {
        store(KEY, 'member');
        stat({ ev: 'act', a: d.already ? 'joined:back' : 'joined' });
        $('[data-join-welcome]', f3).textContent = d.already ? 'Welcome back, ' + d.first + '!' : 'Welcome to the network, ' + d.first + '!';
        const called = $('[data-join-called]', f3); called.hidden = !d.callme; called.textContent = d.callme ? 'Thanks, we’ll give you a call back soon. We’ve sent the team your number.' : '';
        step(3);
      }).catch(x => err(f2, x.message)).finally(() => { b.disabled = false; });
    });
  }

  // ---- the network switch: the big green button. Members (joined with their email code) jump between our sites;
  // everyone else sees the list locked with a "Join free" button. The list comes from the Magpye Map, staff edit it there.
  const nd = $('[data-netd]'), nb = $('[data-netsw]');
  if (nd && nb && typeof nd.showModal === 'function') {
    const ME = 'tc', list = $('[data-netlist]', nd), lead = $('[data-netlead]', nd), jb = $('[data-netjoin]', nd);
    const member = () => { try { return localStorage.getItem('tccn-join') === 'member'; } catch (_) { return false; } };
    // "Already a member? Sign in": members who joined on another device, or on The Magpye Map, prove it with an email code.
    const si = $('[data-netsi]', nd), s1 = $('[data-netsi-1]', nd), s2 = $('[data-netsi-2]', nd);
    let siEmail = '';
    const siErr = (f, m) => { const e = $('[data-netsi-err]', f); e.textContent = m || ''; e.hidden = !m; };
    const siPost = (path, body) => fetch(API + '/tccn/' + path, { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(r => r.json().catch(() => ({})).then(d => (r.ok && d.ok ? d : Promise.reject(new Error(d.error || 'Something went wrong. Please try again.')))));
    const siStep = n => { $('[data-netsi-open]', nd).hidden = n !== 0; s1.hidden = n !== 1; s2.hidden = n !== 2; const f = n === 1 ? s1 : n === 2 ? s2 : null; if (f) { siErr(f, ''); $('input', f).focus(); } };
    $('[data-netsi-open]', nd).addEventListener('click', () => siStep(1));
    $('[data-netsi-back]', nd).addEventListener('click', () => siStep(1));
    s1.addEventListener('submit', e => {
      e.preventDefault();
      const v = s1.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return siErr(s1, 'Please add a valid email address.');
      const b = $('button', s1); b.disabled = true; siErr(s1, '');
      siPost('signin', { email: v }).then(() => { siEmail = v; $('[data-netsi-email]', s2).textContent = v; s2.code.value = ''; siStep(2); })
        .catch(x => siErr(s1, x.message)).finally(() => { b.disabled = false; });
    });
    s2.addEventListener('submit', e => {
      e.preventDefault();
      const code = s2.code.value.replace(/\D/g, '');
      if (code.length !== 6) return siErr(s2, 'Please type the 6-digit code from the email.');
      const b = $('button[value=check]', s2); b.disabled = true; siErr(s2, '');
      siPost('signin/check', { email: siEmail, code }).then(() => {
        try { localStorage.setItem('tccn-join', 'member'); } catch (_) { /* storage blocked */ }
        stat({ ev: 'act', a: 'signin:switch' }); siStep(0); paint();
      }).catch(x => siErr(s2, x.message)).finally(() => { b.disabled = false; });
    });
    let sites = []; try { sites = JSON.parse(nd.dataset.fb || '[]'); } catch (_) { sites = []; }
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const paint = () => {
      const inn = member();
      nb.classList.toggle('lk', !inn);
      lead.textContent = inn ? 'Jump to any of our sites. You’re a member across the whole network.' : 'The network switch is for members. Join free to use it: it takes a minute.';
      list.replaceChildren(...sites.map(x => {
        const here = x.id === ME, go = inn && !here && !x.soon && /^https:\/\//.test(x.url || '');
        const c = el(go ? 'a' : 'div', 'nsc' + (here ? ' on' : '') + (x.soon ? ' soon' : !inn && !here ? ' lkd' : ''));
        if (go) { c.href = x.url; c.rel = 'noopener'; c.dataset.net = x.id; }
        const t = el('span'); t.append(el('b', '', x.name), el('small', '', x.about || ''));
        const i = el('span', 'neti', x.icon || '•'); i.setAttribute('aria-hidden', 'true');
        c.append(i, t, el('em', '', here ? 'You’re here' : x.soon ? 'Coming soon' : inn ? 'Open ↗' : '🔒 Members'));
        return c;
      }));
      jb.hidden = inn; si.hidden = inn;
    };
    paint();
    fetch(API + '/tccn/network', { credentials: 'omit' }).then(r => (r.ok ? r.json() : null)).then(d => { if (d && Array.isArray(d.sites) && d.sites.length) { sites = d.sites; paint(); } }).catch(() => {});
    nb.addEventListener('click', () => { paint(); nd.showModal(); });
    $('[data-netx]', nd).addEventListener('click', () => nd.close());
    nd.addEventListener('click', e => {
      if (e.target === nd) return nd.close();
      const a = e.target.closest('[data-net]'); if (a) stat({ ev: 'act', a: 'switch:' + a.dataset.net });
    });
    jb.addEventListener('click', () => { nd.close(); if (openJoin) openJoin(); });
  }

  // ---- published customer feedback (staff choose which ones in the Magpye Map admin). Built as text, never HTML.
  const rv = $('[data-reviews]');
  if (rv) {
    fetch('https://themagpyemap.co.uk/api/tccn/reviews', { credentials: 'omit' }).then(r => r.ok ? r.json() : null).then(d => {
      const list = d && Array.isArray(d.reviews) ? d.reviews.filter(x => x && x.text).slice(0, 6) : [];
      if (!list.length) return;
      const box = $('[data-reviewlist]', rv), el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
      list.forEach(x => {
        const n = Math.max(1, Math.min(5, Math.round(+x.stars) || 5)), f = el('figure', 'review'), st = el('div', 'stars', '★'.repeat(n));
        st.setAttribute('role', 'img'); st.setAttribute('aria-label', n + ' out of 5 stars');
        if (n < 5) st.appendChild(el('span', '', '★'.repeat(5 - n)));
        const cap = el('figcaption'); cap.appendChild(el('b', '', String(x.name || 'A customer').slice(0, 40)));
        if (x.item) cap.appendChild(document.createTextNode(' · ' + String(x.item).slice(0, 60)));
        f.append(st, el('blockquote', '', '“' + String(x.text).slice(0, 1000) + '”'), cap);
        box.appendChild(f);
      });
      rv.hidden = false;
    }).catch(() => {});
  }

  // ---- surname certificate order: builds a WhatsApp or email message; nothing is stored here
  const sf = $('[data-surname]');
  if (sf) {
    sf.addEventListener('submit', e => {
      e.preventDefault();
      const err = $('.form-err', sf), surname = sf.surname.value.trim(), who = sf.for.value.trim();
      const miss = surname.length < 2 ? 'Please add the surname you’d like us to research.' : '';
      err.hidden = !miss; err.textContent = miss;
      if (miss) { sf.surname.focus(); return; }
      if (e.submitter && e.submitter.value === 'pay') {
        const link = payLinks.cert;
        if (!link || onHold) return;
        stat({ ev: 'act', a: 'certificate:pay' });
        // the reference tells our admin which surname the payment is for (letters, numbers and dashes only)
        const slug = surname.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase() || 'name';
        location.href = link + '?client_reference_id=' + encodeURIComponent('jcert-' + slug + '-' + Date.now().toString(36));
        return;
      }
      stat({ ev: 'act', a: 'certificate:ask' });
      const text = `Hi TCCN, I'd like to order a surname history certificate.\nSurname: ${surname}` + (who ? `\nName for the certificate: ${who}` : '') + `\n\nPlease let me know the price and postage.`;
      location.href = (e.submitter && e.submitter.value === 'mail')
        ? `mailto:${EMAIL}?subject=${encodeURIComponent('Surname certificate: ' + surname)}&body=${encodeURIComponent(text)}`
        : waUrl(text);
    });
  }

  // ---- Q&A search and topic filter (also reads ?q= so searches can be shared)
  const qs = $('[data-qsearch]');
  if (qs) {
    let topic = '', qTimer = 0, qSent = '';
    const run = () => {
      const words = qs.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      $$('[data-qgroup]').forEach(g => {
        let shown = 0;
        $$('[data-q]', g).forEach(d => {
          const ok = (!topic || g.dataset.qgroup === topic) && words.every(w => d.textContent.toLowerCase().includes(w));
          d.hidden = !ok; if (ok) { shown++; if (words.length) d.open = true; }
        });
        g.hidden = !shown; n += shown;
      });
      $('[data-qcount]').textContent = n === 1 ? '1 question' : `${n} questions`;
      $('[data-qnone]').hidden = n > 0;
      const u = new URL(location); words.length ? u.searchParams.set('q', qs.value.trim()) : u.searchParams.delete('q'); history.replaceState(null, '', u);
      // count the search once the visitor stops typing (searches with no answer show us what to add)
      clearTimeout(qTimer); const q = qs.value.trim();
      if (q.length >= 2 && q !== qSent) qTimer = setTimeout(() => { qSent = q; stat({ ev: 'search', q, hits: n }); }, 1500);
    };
    $$('[data-qfilter]').forEach(c => c.addEventListener('click', () => {
      topic = c.dataset.qfilter; $$('[data-qfilter]').forEach(x => x.setAttribute('aria-pressed', x === c)); run();
    }));
    qs.addEventListener('input', run);
    const q0 = new URLSearchParams(location.search).get('q'); if (q0) { qs.value = q0.slice(0, 80); run(); }
  }

  // ---- community needs and suggestions: sent to our team only
  const sg = $('[data-suggest]');
  if (sg) sg.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('.form-err', sg), ok = $('.form-ok', sg), btn = $('button[type=submit]', sg);
    const text = sg.text.value.trim(), email = sg.email.value.trim();
    const miss = text.length < 10 ? 'Please tell us a little more (at least a sentence).' : email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) ? 'Please check your email address, or leave it empty.' : '';
    ok.hidden = true; err.hidden = !miss; err.textContent = miss;
    if (miss) { (text.length < 10 ? sg.text : sg.email).focus(); return; }
    btn.disabled = true;
    try {
      const r = await fetch(API + '/tccn/suggest', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ kind: ($('input[name=kind]:checked', sg) || {}).value, area: sg.area.value.trim(), text, name: sg.name.value.trim(), email, reply: sg.reply.checked }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'We couldn’t send that just now. Please try again, or message us on WhatsApp.');
      sg.reset(); ok.hidden = false; stat({ ev: 'act', a: 'suggestion' });
    } catch (x) { err.textContent = x.message; err.hidden = false; }
    btn.disabled = false;
  });

  // ---- share buttons
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const data = { title: b.dataset.title, url: location.href.split('#')[0] };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); b.lastChild.textContent = ' Link copied'; }
    } catch (_) { /* the person closed the share sheet */ }
  }));

  // ---- gentle reveal of sections as they scroll in
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('main .sec .wrap > *').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rv'); io.observe(el); } });
  }
})();

// Films (Media page): load YouTube's player only after the visitor presses play.
(() => {
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-ytplay]'), b = go ? go.closest('figure')?.querySelector('[data-ytv]') : e.target.closest('[data-ytv]'); if (!b) return; if (go) go.remove();
    const id = b.dataset.ytv; if (!/^[\w-]{11}$/.test(id)) return;
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    f.title = b.getAttribute('aria-label') || 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    b.replaceWith(f);
  });
})();
