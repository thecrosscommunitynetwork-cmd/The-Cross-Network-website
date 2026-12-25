// Sends the "What do you need?" form to the Magpye Map server (the TCCN site itself stores nothing).
{
  const f = document.querySelector('[data-lead]');
  if (f) {
    const err = f.querySelector('.form-err'), ok = f.querySelector('.form-ok'), btn = f.querySelector('button[type=submit]');
    const show = (el, t) => { err.hidden = ok.hidden = true; el.textContent = t; el.hidden = false; };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const needs = [...f.querySelectorAll('input[name=needs]:checked')].map(i => i.value);
      const body = { first: f.first.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), msg: f.msg.value.trim(), needs,
        follow: f.follow.checked, agree: f.agree.checked, website: f.website.value, src: (new URLSearchParams(location.search).get('s') || document.referrer.replace(/^https?:\/\//, '')).slice(0, 60) };
      if (!needs.length) return show(err, 'Please pick at least one thing you need.');
      if (body.first.length < 2) return show(err, 'Please add your first name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return show(err, 'Please add a valid email address.');
      if (!body.agree) return show(err, 'Please agree to the privacy policy so we can reply.');
      btn.disabled = true;
      try {
        const r = await fetch('https://themagpyemap.co.uk/api/tccn/lead', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Please try again, or email info@thecrossnetwork.co.uk.');
        f.querySelectorAll('fieldset').forEach((fs, i) => { if (i < 2) fs.hidden = true; });
        f.querySelectorAll('.tick, .ctas').forEach(x => x.hidden = true);
        show(ok, 'Thank you, ' + body.first + '! We’ve emailed you a copy, and one of the team will reply soon. (Check your junk folder if you can’t see it.)');
        ok.scrollIntoView({ block: 'center' });
      } catch (x) { show(err, x.message); btn.disabled = false; }
    });
  }
}
