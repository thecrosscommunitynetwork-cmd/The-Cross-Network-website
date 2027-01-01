(async () => {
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
})();