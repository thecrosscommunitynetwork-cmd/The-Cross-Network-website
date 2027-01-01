// Gives every post that hasn't gone out yet a fresh, irregular time, different every day
// (e.g. 11:21, 17:08, 19:52), so the feed doesn't look run by a bot (Steve, 16 Dec 2026).
//   node shuffle-times.mjs plan  [from YYYY-MM-DD]   -> shows the new times, changes nothing
//   node shuffle-times.mjs apply [from YYYY-MM-DD]   -> saves them
// It only moves times. It never posts, approves or un-approves anything; each post keeps its day and order.
// Run: NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node shuffle-times.mjs plan
export const BANDS = [ // [from, to] in minutes after midnight, UK time
  [9 * 60 + 5, 13 * 60 + 55],   // daytime post (was 12:15)
  [15 * 60 + 40, 18 * 60 + 25], // TCCN video (was 17:30)
  [18 * 60 + 40, 21 * 60 + 35], // evening story video (was 19:45)
];
const GAP = 70; // minutes between two posts on the same day

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// Minutes that don't look scheduled: never on 0 or 5.
export const oddMinute = m => (m % 5 === 0 ? m + 2 : m);
export const bandOf = mins => (mins < 14 * 60 + 30 ? 0 : mins < 18 * 60 + 35 ? 1 : 2);

// Pick a time in each band for one day; `day` is 'YYYY-MM-DD', `bands` the band of each post in time order.
export function pickTimes(day, bands, used = new Set()) {
  const out = [];
  bands.forEach((b, i) => {
    const [lo, hi] = BANDS[b];
    let from = lo, best = null;
    if (out.length) from = Math.max(lo, out[out.length - 1] + GAP);
    for (let k = 0; k < 40 && best === null; k++) {
      const span = Math.max(1, hi - from);
      const t = oddMinute(from + (hash(day + ':' + i + ':' + k) % span));
      if (t <= hi + 2 && !used.has(b + ':' + t)) best = t;
    }
    if (best === null) best = oddMinute(Math.min(hi, from));
    used.add(b + ':' + best);
    out.push(best);
  });
  return out;
}

// UK wall-clock -> epoch ms (handles GMT/BST).
export function ukTime(day, mins) {
  const [y, m, d] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, Math.floor(mins / 60), mins % 60);
  const off = new Date(guess).toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const [oh, om] = off.split(':').map(Number);
  return guess - ((oh * 60 + om) - mins) * 6e4;
}
const ukDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const ukMins = ms => { const [h, m] = new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23' }).split(':').map(Number); return h * 60 + m; };

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, fromDay] = process.argv.slice(2);
  const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  if (!ACCOUNT || !TOKEN || !['plan', 'apply'].includes(cmd) || (fromDay && !/^\d{4}-\d\d-\d\d$/.test(fromDay))) {
    console.error('Usage: node shuffle-times.mjs plan|apply [from YYYY-MM-DD]'); process.exit(1);
  }
  const api = async (p, body) => {
    for (let tries = 0; ; tries++) {
      try {
        const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        const j = await r.json();
        if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300));
        return j.result;
      } catch (e) { if (tries >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
    }
  };
  const db = (await api('')).find(d => d.name === 'magpye-map');
  const q = async (sql, params = []) => (await api('/' + db.uuid + '/query', { sql, params }))[0].results;
  const start = fromDay ? ukTime(fromDay, 0) : Date.now() + 2 * 36e5; // never touch anything due in the next 2 hours
  const rows = await q("SELECT path, data FROM docs WHERE coll='spost' AND del=0 AND json_extract(data,'$.res') IS NULL AND json_extract(data,'$.when') >= ?1", [start]);
  const posts = rows.map(r => ({ path: r.path, d: JSON.parse(r.data) })).sort((a, b) => a.d.when - b.d.when);
  const byDay = new Map();
  for (const p of posts) { const k = ukDay(p.d.when); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(p); }
  const used = new Set();
  let n = 0;
  for (const [day, list] of byDay) {
    const times = pickTimes(day, list.map(p => bandOf(ukMins(p.d.when))), used);
    for (let i = 0; i < list.length; i++) {
      const p = list[i], when = ukTime(day, times[i]), hhmm = String(Math.floor(times[i] / 60)).padStart(2, '0') + ':' + String(times[i] % 60).padStart(2, '0');
      console.log(day, new Date(p.d.when).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }), '->', hhmm, p.path.slice(6));
      if (cmd === 'apply' && when !== p.d.when) { await q('UPDATE docs SET data=?2, t=?3 WHERE path=?1', [p.path, JSON.stringify({ ...p.d, when }), Date.now()]); n++; }
    }
  }
  if (cmd === 'apply') console.log('Moved', n, 'posts.');
}
