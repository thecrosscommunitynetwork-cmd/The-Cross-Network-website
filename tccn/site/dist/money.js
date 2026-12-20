// Money made simple: sliders, growth bars, the two-friends race, inflation and the basket demo.
{
  const $ = id => document.getElementById(id);
  const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
  document.querySelectorAll('[data-c]').forEach(el => el.style.setProperty('--c', el.dataset.c));

  // money saved monthly, growing at a yearly rate (compounded monthly)
  const grow = (monthly, years, ratePct) => {
    const r = ratePct / 100 / 12; let bal = 0; const byYear = [];
    for (let m = 1; m <= years * 12; m++) { bal = bal * (1 + r) + monthly; if (m % 12 === 0) byYear.push(bal); }
    return byYear;
  };

  const amt = $('mAmt'), yrs = $('mYrs'), rate = $('mRate');
  function drawGrowth() {
    const a = +amt.value, y = +yrs.value, r = +rate.value;
    $('oAmt').textContent = gbp(a); $('oYrs').textContent = y; $('oRate').textContent = r + '%';
    const by = grow(a, y, r), total = by[by.length - 1] || 0, paid = a * 12 * y;
    $('gTotal').textContent = gbp(total); $('gIn').textContent = gbp(paid); $('gGr').textContent = gbp(Math.max(0, total - paid));
    const step = Math.max(1, Math.ceil(y / 12)), rows = [];
    for (let i = step; i <= y; i += step) rows.push(i);
    if (rows[rows.length - 1] !== y) rows.push(y);
    $('gBars').innerHTML = rows.map(i => {
      const bal = by[i - 1], put = a * 12 * i, w = total ? bal / total * 100 : 0, pin = bal ? put / bal * 100 : 0;
      return `<div class="row"><span>Year ${i}</span><div class="bar"><i data-w="${w}"><em data-w="${pin}"></em></i></div><b>${gbp(bal)}</b></div>`;
    }).join('');
    drawRace();
  }

  const rA = $('rA'), rB = $('rB');
  function drawRace() {
    const a = +amt.value, r = +rate.value, people = [['First friend', +rA.value, 'pa'], ['Second friend', +rB.value, 'pb']];
    $('oA').textContent = $('oA2').textContent = rA.value; $('oB').textContent = $('oB2').textContent = rB.value;
    const res = people.map(([n, age, c]) => { const y = Math.max(0, 60 - age), by = grow(a, y, r); return { n, age, c, y, paid: a * 12 * y, total: by[by.length - 1] || 0 }; });
    const max = Math.max(...res.map(x => x.total), 1);
    $('race').innerHTML = res.map(x => `<div class="runner ${x.c}"><p><b>${x.n}</b> starts at ${x.age}, saves for ${x.y} years</p><div class="track"><i data-w="${x.total / max * 100}"></i></div><p class="sum"><b>${gbp(x.total)}</b> at 60 <span>(paid in ${gbp(x.paid)})</span></p></div>`).join('');
    const d = res[0].total - res[1].total;
    $('race').insertAdjacentHTML('beforeend', `<p class="gap">${d >= 0 ? `Starting ${Math.abs(res[1].age - res[0].age)} years earlier gives the first friend <b>${gbp(d)}</b> more.` : `This time the second friend starts first and ends up <b>${gbp(-d)}</b> ahead.`}</p>`);
    setWidths();
  }

  // the site's security rules block style="" written as text, so widths are set through script
  function setWidths() {
    document.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w + '%'; el.removeAttribute('data-w'); });
  }

  const iY = $('iYrs'), iR = $('iRate');
  function drawShrink() {
    const y = +iY.value, r = +iR.value, v = 100 / (1 + r / 100) ** y;
    $('oI').textContent = y; $('oIR').textContent = r + '%'; $('iVal').textContent = gbp(v);
    $('iNote').style.setProperty('--s', Math.max(0.35, v / 100));
  }

  // account guide: filter by group
  const chips = document.querySelectorAll('.chip'), accs = document.querySelectorAll('.acc');
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.f;
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    accs.forEach(a => { a.hidden = f !== 'all' && a.dataset.g !== f; });
  }));

  // basket demo: 30 made-up companies, each up or down in a year
  const dots = $('bDots');
  function roll() {
    const ch = Array.from({ length: 30 }, () => Math.round((Math.random() * 60 - 22)));
    const one = ch[0], avg = ch.reduce((s, x) => s + x, 0) / ch.length;
    dots.innerHTML = ch.map((c, i) => `<span class="${c >= 0 ? 'up' : 'dn'}${i === 0 ? ' one' : ''}" title="${c}%">${c >= 0 ? '+' : ''}${c}%</span>`).join('');
    $('bRes').innerHTML = `Just the one company (circled): <b class="${one >= 0 ? 'up' : 'dn'}">${one >= 0 ? '+' : ''}${one}%</b>. The whole basket: <b class="${avg >= 0 ? 'up' : 'dn'}">${avg >= 0 ? '+' : ''}${avg.toFixed(1)}%</b>.`;
  }
  $('bRoll').addEventListener('click', roll);

  [amt, yrs, rate].forEach(el => el.addEventListener('input', drawGrowth));
  [rA, rB].forEach(el => el.addEventListener('input', drawRace));
  [iY, iR].forEach(el => el.addEventListener('input', drawShrink));
  document.querySelectorAll('[data-until]').forEach(el => { if (Date.now() >= +el.dataset.until) el.remove(); });
  drawGrowth(); drawShrink(); roll();
}
