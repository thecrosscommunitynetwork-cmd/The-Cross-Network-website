// "What do you need?" form, in two short steps. Sends to the Magpye Map server (the TCCN site itself stores nothing).
// ?need=websites (set by the button they came from) ticks that box and opens step 2. Without scripts every field shows.
{
  const f = document.querySelector('[data-lead]');
  if (f) {
    const $ = s => f.querySelector(s), done = document.querySelector('[data-lead-done]');
    const one = $('[data-lead-1]'), two = $('[data-lead-2]'), three = $('[data-lead-3]'), stepT = $('[data-lead-step]'), picked = $('[data-lead-picked]');
    const err1 = $('[data-lead-err1]'), err2 = $('[data-lead-err2]'), btn = $('button[type=submit]');
    const q = new URLSearchParams(location.search), track = a => document.dispatchEvent(new CustomEvent('tccn-stat', { detail: 'enquire:' + a }));
    const boxes = [...f.querySelectorAll('input[name=needs]')], chosen = () => boxes.filter(i => i.checked);
    const names = () => chosen().map(i => i.parentElement.querySelector('b').textContent).join(', ');
    const say = (el, t, field) => { err1.hidden = err2.hidden = true; el.textContent = t; el.hidden = false; if (field) field.focus(); };
    // the page that sent them here, or ?s= from an advert or The Magpye Map
    let from = q.get('s') || '';
    if (!from) try { const r = new URL(document.referrer); from = r.origin === location.origin ? r.pathname : r.hostname; } catch (_) { from = ''; }
    const go = (n, user) => {
      one.hidden = n !== 1; two.hidden = three.hidden = n !== 2; err1.hidden = err2.hidden = true;
      stepT.textContent = 'Step ' + n + ' of 2'; picked.firstElementChild.textContent = 'You picked: ' + names() + '.';
      if (user) { stepT.scrollIntoView({ block: 'center' }); (n === 1 ? boxes[0] : f.first).focus({ preventScroll: true }); }
    };
    stepT.hidden = picked.hidden = $('[data-lead-nextbox]').hidden = false;
    const want = (q.get('need') || '').split(',');
    boxes.forEach(b => { if (want.includes(b.value)) b.checked = true; });
    go(chosen().length ? 2 : 1);
    const next = () => { if (!chosen().length) return say(err1, 'Please pick at least one thing you need.'); track('details'); go(2, true); };
    $('[data-lead-next]').addEventListener('click', next);
    $('[data-lead-back]').addEventListener('click', () => go(1, true));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (two.hidden) return next();
      const body = { first: f.first.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), msg: f.msg.value.trim(), when: f.when.value,
        needs: chosen().map(i => i.value), follow: f.follow.checked, agree: f.agree.checked, website: f.website.value, src: from.slice(0, 60) };
      if (body.first.length < 2) return say(err2, 'Please add your first name.', f.first);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return say(err2, 'Please add a valid email address.', f.email);
      if (!body.agree) return say(err2, 'Please agree to the privacy policy so we can reply.', f.agree);
      btn.disabled = true; err2.hidden = true;
      try {
        const r = await fetch('https://themagpyemap.co.uk/api/tccn/lead', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Please try again, or email info@thecrossnetwork.co.uk.');
        track('sent');
        done.querySelector('[data-lead-thanks]').textContent = 'Thank you, ' + body.first + '!';
        done.querySelector('[data-lead-mailed]').hidden = j.mailed === false;
        done.querySelector('[data-lead-wa]').href = 'https://wa.me/447863617999?text=' + encodeURIComponent('Hi TCCN, I’m ' + body.first + '. I’ve just sent an enquiry about: ' + names() + '.');
        try { done.querySelector('[data-join-li]').hidden = localStorage.getItem('tccn-join') === 'member'; } catch (_) { /* storage blocked */ }
        f.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' });
      } catch (x) { track('failed'); say(err2, x instanceof TypeError ? 'We couldn’t send that. Check your connection and try again, or email info@thecrossnetwork.co.uk.' : x.message); btn.disabled = false; }
    });
  }
}
