// Writes SCHEDULE.md: every social post still to go out, in UK time, with where it goes and whether Steve has approved it.
// Steve asked for this list on 24 Dec 2026. The hourly job re-runs it so the file stays current.
// Run (from sidequest/marketing): NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node schedule.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_API_TOKEN: TOKEN } = process.env;
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }
const api = async (p, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300)); return j.result;
};
const db = (await api('')).find(d => d.name === 'magpye-map');
const rows = (await api('/' + db.uuid + '/query', { sql: "SELECT path, data FROM docs WHERE coll='spost' AND del=0" }))[0].results;

const PLACE = { ig: 'Instagram', fb: 'TCCN Facebook', fbm: 'Magpye Facebook', tt: 'TikTok', li: 'LinkedIn' };
const now = Date.now(), list = [];
for (const r of rows) {
  const s = JSON.parse(r.data), when = +s.when || Date.parse(s.when);
  if (!(when > now)) continue;
  const where = Object.entries(s.on || {}).filter(([k, v]) => v && (PLACE[k] || k === 'yt'))
    .map(([k]) => k === 'yt' ? (s.brand === 'tccn' ? 'YouTube (CIC Insider)' : 'YouTube (OMG Exploring)') : PLACE[k]);
  list.push({ when, title: String(s.title || s.headline || r.path).replace(/^TCCN: /, ''), ok: !!s.ok, where });
}
list.sort((a, b) => a.when - b.when);
const day = t => new Date(t).toLocaleDateString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long' });
const time = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
const waiting = list.filter(x => !x.ok).length;
let md = `# What goes live, and when\n\nUK times. Made ${new Date(now).toLocaleString('en-GB', { timeZone: 'Europe/London' })}. ` +
  `${list.length} posts to come; ${waiting ? `**${waiting} still need your Approve** (marked ⏳) in the admin panel's Social posts box.` : 'all approved.'}\n`;
let last = '';
for (const x of list) {
  const d = day(x.when);
  if (d !== last) { md += `\n## ${d}\n\n`; last = d; }
  md += `- ${time(x.when)} ${x.ok ? '✅' : '⏳'} **${x.title.replace(/[*_`]/g, '')}** → ${x.where.join(', ') || 'no platform ticked'}\n`;
}
fs.writeFileSync(path.join(HERE, 'SCHEDULE.md'), md);
console.log(`SCHEDULE.md: ${list.length} posts, ${waiting} waiting for approval.`);
